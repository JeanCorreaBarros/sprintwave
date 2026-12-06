import { requireAdmin } from "@/lib/guard";
import { openaiError } from "@/lib/ai";
import { getAjustes, openaiKey } from "@/lib/store";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

const PROMPT = `Esta es una captura de WhatsApp de un proveedor de tenis: arriba una foto del producto y abajo un texto.
Responde SOLO JSON con esta forma:
{"nombre": string, "marca": string, "tallas": string[], "precioMayorista": number, "domicilioIncluido": boolean,
 "foto": {"x": number, "y": number, "w": number, "h": number}}
Reglas:
- "marca": la marca (Nike, Adidas, Vans, New Balance, Puma…). "nombre": el resto del nombre del producto SIN la marca (ej: "R1 Charol Low Jordan Blanco Negro").
- "tallas": cada talla como texto ("36","37"…). Si dice un rango "36 al 40", escribe todas.
- "precioMayorista": en pesos colombianos como número entero. "$110mil" = 110000, "$95.000" = 95000, "125k" = 125000.
- "domicilioIncluido": true si dice domicilio/domi incluido, envío gratis o similar.
- "foto": el rectángulo de la FOTO del producto dentro de la imagen, en fracciones de 0 a 1 (x,y = esquina superior izquierda). Sin el texto de abajo ni los bordes del chat.
- Ignora números de teléfono y nombres de vendedores: no los incluyas en nada.`;

type Leido = { nombre?: string; marca?: string; tallas?: unknown[]; precioMayorista?: number; domicilioIncluido?: boolean; foto?: { x?: number; y?: number; w?: number; h?: number } };
const frac = (v: unknown) => Math.max(0, Math.min(1, Number(v) || 0));
const limpio = (v: unknown, n: number) => String(v ?? "").replace(/[\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);

/** Lee una captura del proveedor: nombre, marca, tallas, precio mayorista, si trae domicilio y dónde está la foto */
export async function POST(req: Request) {
  // pase lo que pase, siempre responde JSON con un mensaje claro (nunca una página de error)
  try { return await leer(req); } catch (e) {
    const m = (e as Error)?.name === "TimeoutError" ? "OpenAI tardó demasiado en responder. Intenta de nuevo." : `No se pudo leer la captura: ${(e as Error)?.message || e}`;
    console.error("[1.1 leer]", e);
    return Response.json({ error: m }, { status: 422 });
  }
}

async function leer(req: Request) {
  const deny = await requireAdmin(); if (deny) return deny;
  const key = await openaiKey();
  if (!key) return Response.json({ error: "Para leer capturas configura tu llave de OpenAI en Ajustes." }, { status: 400 });
  const f = (await req.formData().catch(() => null))?.get("captura");
  if (!(f instanceof File) || !f.type.startsWith("image/")) return Response.json({ error: "Sube una captura (JPG, PNG o WebP)" }, { status: 400 });
  if (f.size > 10e6) return Response.json({ error: "La captura pesa más de 10 MB" }, { status: 400 });
  const b64 = Buffer.from(await f.arrayBuffer()).toString("base64");
  const a = await getAjustes();
  const r = await fetch("https://api.openai.com/v1/chat/completions", {
    signal: AbortSignal.timeout(90_000),
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: a.openaiModeloTexto || "gpt-4.1-mini", response_format: { type: "json_object" }, temperature: 0,
      messages: [{ role: "user", content: [{ type: "text", text: PROMPT }, { type: "image_url", image_url: { url: `data:${f.type};base64,${b64}`, detail: "high" } }] }],
    }),
  });
  if (!r.ok) return Response.json({ error: await openaiError(r) }, { status: 422 });
  let d: Leido = {};
  try { d = JSON.parse((await r.json()).choices[0].message.content); } catch { return Response.json({ error: "No pude leer la captura" }, { status: 422 }); }
  const tallas = [...new Set((Array.isArray(d.tallas) ? d.tallas : []).map((t) => limpio(t, 6).replace(/[^\d.,½]/g, "")).filter(Boolean))].slice(0, 25);
  const x = frac(d.foto?.x), y = frac(d.foto?.y);
  const foto = d.foto ? { x, y, w: Math.min(frac(d.foto.w), 1 - x), h: Math.min(frac(d.foto.h), 1 - y) } : null;
  return Response.json({
    nombre: limpio(d.nombre, 80), marca: limpio(d.marca, 40), tallas,
    costo: Math.max(0, Math.min(Math.round(Number(d.precioMayorista) || 0), 1e8)),
    domiProveedor: !!d.domicilioIncluido,
    foto: foto && foto.w > 0.1 && foto.h > 0.1 ? foto : null,
  });
}
