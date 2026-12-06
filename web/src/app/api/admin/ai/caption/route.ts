import { requireAdmin } from "@/lib/guard";
import { getAjustes, getProductosPrivados, openaiKey } from "@/lib/store";
import { openaiError } from "@/lib/ai";
import { aplicarPrecios } from "@/lib/pricing";

export const dynamic = "force-dynamic";

const money = (n: number) => "$" + Math.round(n).toLocaleString("es-CO");

export async function POST(req: Request) {
  const deny = await requireAdmin(); if (deny) return deny;
  const key = await openaiKey();
  if (!key) return Response.json({ error: "Configura tu llave de OpenAI en Ajustes." }, { status: 400 });
  const { productId, red = "instagram", tono = "juvenil y cercano" } = await req.json();
  const [a, { productos }] = await Promise.all([getAjustes(), getProductosPrivados()]);
  const raw = productos.find((x) => x.id === productId);
  if (!raw) return Response.json({ error: "Producto no encontrado" }, { status: 404 });

  const p = aplicarPrecios(raw, a); // precio de venta al cliente
  const tallas = p.tallas.filter((t) => t.stock > 0).map((t) => t.talla).join(", ");
  const datos = [
    `Producto: ${p.nombre} (${p.marca}${p.modelo ? " " + p.modelo : ""})`,
    `Precio: ${money(p.precio)}${p.precioAntes ? ` (antes ${money(p.precioAntes)}, en promoción)` : ""}`,
    `Tallas disponibles: ${tallas || "consultar"}`,
    `Negocio: ${a.nombre}. Pedidos por WhatsApp ${a.whatsappVisible}${a.instagram ? `. Instagram @${a.instagram}` : ""}.`,
  ].join("\n");

  // Nunca se le pasan al modelo el proveedor ni los costos
  const r = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: a.openaiModeloTexto || "gpt-4.1-mini",
      messages: [
        { role: "system", content: "Eres copywriter de una tienda de tenis en Colombia. Escribes en español colombiano, natural, con emojis moderados. Nunca inventes datos: usa solo precio, tallas y contacto dados. No menciones proveedores ni costos." },
        { role: "user", content: `Escribe un texto de venta para ${red === "whatsapp" ? "un Estado de WhatsApp (máx. 3 líneas)" : "un post de Instagram (máx. 6 líneas + 8 hashtags relevantes en Colombia)"} con tono ${tono}. Incluye un llamado a la acción para pedir por WhatsApp.\n\n${datos}` },
      ],
      temperature: 0.8,
    }),
  });
  if (!r.ok) return Response.json({ error: await openaiError(r) }, { status: 422 });
  const j = await r.json();
  return Response.json({ texto: j?.choices?.[0]?.message?.content?.trim() || "" });
}
