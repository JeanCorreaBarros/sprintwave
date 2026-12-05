// Mensajes listos para copiar y enviar al cliente en cada pedido (en orden: 1, 2, 3…)
export type PlantillaMensaje = { id: string; titulo: string; texto: string };

export const MENSAJES_DEFAULT: PlantillaMensaje[] = [
  {
    id: "pago", titulo: "💳 Medios de pago",
    texto: `💳 *MEDIOS DE PAGO – {TIENDA}* 👟

*NEQUI*
📱 {whatsapp}
👤 (nombre del titular)
🪪 C.C. (cédula del titular)

*📦 FORMA DE PAGO*

✅ 50% de anticipo para confirmar y preparar tu pedido.

🚚 50% restante al momento de recibir tu producto.

📲 Una vez realizado el anticipo, envíanos el comprobante de pago para confirmar tu compra.

🖤 *¡Compra con confianza en {TIENDA}!*

*ESTILO • CALIDAD • ACTITUD*`,
  },
  {
    id: "como", titulo: "📦 Cómo manejamos los pedidos",
    texto: `👟 ¡Te explico cómo manejamos los pedidos!

📦 Los pedidos se realizan los días {dia} y tienen un tiempo de entrega aproximado de *{min} a {max} días hábiles*.

💳 *Forma de pago:*
- 50% de anticipo para confirmar tu pedido.
- El 50% restante lo cancelas cuando recibas tu producto. 🚚

Precio tal como aparece en nuestra página web.

🖤 ¡Así de fácil! En {TIENDA} queremos brindarte calidad, confianza y seguridad en cada compra.

*¡Gracias por elegirnos!*`,
  },
];

export type DatosMensaje = { tienda: string; whatsapp: string; cliente: string; pedido: string; total: number; dia: string; min: number; max: number };

const money = (n: number) => "$" + Math.round(n || 0).toLocaleString("es-CO");

/** Llena las variables. WhatsApp usa *negrita* (un asterisco): convierte **x** a *x*. */
export function llenarMensaje(t: string, d: DatosMensaje) {
  const v: Record<string, string> = {
    TIENDA: d.tienda.toUpperCase(), tienda: d.tienda, whatsapp: d.whatsapp, cliente: d.cliente.split(" ")[0] || "", pedido: d.pedido,
    total: money(d.total), anticipo: money(Math.ceil(d.total / 2)), resto: money(d.total - Math.ceil(d.total / 2)),
    dia: d.dia, min: String(d.min), max: String(d.max),
  };
  return t.replace(/\*\*(.+?)\*\*/g, "*$1*").replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m);
}

export const VARIABLES = "{cliente} {pedido} {total} {anticipo} {resto} {tienda} {TIENDA} {whatsapp} {dia} {min} {max}";

export function limpiarMensajes(v: unknown): PlantillaMensaje[] {
  if (!Array.isArray(v)) return MENSAJES_DEFAULT;
  return v.slice(0, 10).map((x, i) => ({
    id: String(x?.id || `m${i}`).replace(/[^\w-]/g, "").slice(0, 20) || `m${i}`,
    titulo: String(x?.titulo || "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 60),
    texto: String(x?.texto || "").replace(/[\u0000-\u0008\u000b-\u001f]/g, "").slice(0, 3000),
  })).filter((x) => x.texto.trim());
}
