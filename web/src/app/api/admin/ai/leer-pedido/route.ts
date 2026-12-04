import { requireAdmin } from "@/lib/guard";
import { openaiError } from "@/lib/ai";
import { norm } from "@/lib/format";
import { getAjustes, getProductosPrivados, openaiKey } from "@/lib/store";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

type Leido = { nombre: string; marca?: string; talla?: string; cantidad?: number };

/** Busca el producto del catálogo que mejor coincide con un nombre escrito por el cliente */
function match(item: Leido, productos: { id: string; nombre: string; marca: string; tallas: { talla: string }[] }[]) {
  const words = norm(`${item.nombre} ${item.marca || ""}`).split(/[^a-z0-9]+/).filter((w) => w.length > 1);
  let best: { id: string; score: number } | null = null;
  for (const p of productos) {
    const hay = norm(`${p.nombre} ${p.marca}`);
    const tokens = new Set(hay.split(/[^a-z0-9]+/));
    let s = 0;
    for (const w of words) s += tokens.has(w) ? 2 : hay.includes(w) ? 1 : 0;
    const score = words.length ? s / (2 * words.length) : 0;
    if (!best || score > best.score) best = { id: p.id, score };
  }
  return best && best.score >= 0.45 ? best : null;
}

// Lee una foto/captura/PDF de un pedido (aunque no lo haya generado el catálogo) con OpenAI
export async function POST(req: Request) {
  const deny = await requireAdmin(); if (deny) return deny;
  const key = await openaiKey();
  if (!key) return Response.json({ error: "Para leer imágenes de pedidos configura tu llave de OpenAI en Ajustes." }, { status: 400 });
  const form = await req.formData();
  const file = form.get("archivo");
  const texto = String(form.get("texto") || "").slice(0, 8000);
  const content: unknown[] = [{ type: "text", text:
    "Extrae los productos de este pedido de tenis/zapatillas. Responde SOLO JSON con la forma " +
    '{"pedidoId": string|null, "items": [{"nombre": string, "marca": string|null, "talla": string|null, "cantidad": number}]}. ' +
    "pedidoId es un código de 8 caracteres si aparece (ej: #K7X2QM9A). Tallas colombianas (33-45). Si no hay cantidad, usa 1." +
    (texto ? `\n\nTexto del pedido:\n${texto}` : "") }];
  if (file instanceof File) {
    if (file.size > 15e6) return Response.json({ error: "Archivo muy grande (máx. 15 MB)" }, { status: 400 });
    const b64 = Buffer.from(await file.arrayBuffer()).toString("base64");
    if (file.type === "application/pdf") content.push({ type: "file", file: { filename: file.name || "pedido.pdf", file_data: `data:application/pdf;base64,${b64}` } });
    else if (file.type.startsWith("image/")) content.push({ type: "image_url", image_url: { url: `data:${file.type};base64,${b64}` } });
    else return Response.json({ error: "Sube una imagen (JPG/PNG) o un PDF" }, { status: 400 });
  }
  const a = await getAjustes();
  const r = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: a.openaiModeloTexto || "gpt-4.1-mini", response_format: { type: "json_object" }, temperature: 0, messages: [{ role: "user", content }] }),
  });
  if (!r.ok) return Response.json({ error: await openaiError(r) }, { status: 502 });
  let data: { pedidoId?: string | null; items?: Leido[] } = {};
  try { data = JSON.parse((await r.json()).choices[0].message.content); } catch { return Response.json({ error: "No pude entender el documento" }, { status: 422 }); }

  const { productos } = await getProductosPrivados();
  const lineas = [], noEncontrados: string[] = [];
  for (const it of (data.items || []).slice(0, 40)) {
    const m = match(it, productos);
    if (!m) { noEncontrados.push(`${it.nombre}${it.talla ? ` (talla ${it.talla})` : ""}`); continue; }
    const p = productos.find((x) => x.id === m.id)!;
    const talla = it.talla && p.tallas.some((t) => t.talla === String(it.talla)) ? String(it.talla) : p.tallas.find((t) => t.stock > 0)?.talla || p.tallas[0]?.talla || "";
    lineas.push({ id: p.id, talla, qty: Math.max(1, Math.min(Number(it.cantidad) || 1, 50)), leido: it.nombre, confianza: Math.round(m.score * 100) });
  }
  return Response.json({ pedidoId: data.pedidoId?.replace(/[^A-Z2-9]/gi, "").toUpperCase() || null, lineas, noEncontrados });
}
