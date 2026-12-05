// Políticas y condiciones de la tienda: editables desde Mi negocio, con textos listos por defecto
export type SeccionPolitica = { id: string; icono: string; titulo: string; texto: string };
export type Politicas = {
  activo: boolean;
  diaPedidos: number;      // 0 = domingo … 1 = lunes … 6 = sábado (día en que se realizan los pedidos)
  diasMin: number;         // días hábiles de entrega (mínimo)
  diasMax: number;         // días hábiles de entrega (máximo)
  actualizado: string;     // fecha visible "Última actualización"
  secciones: SeccionPolitica[];
};

export const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

export const POLITICAS_DEFAULT: Politicas = {
  activo: true,
  diaPedidos: 1,
  diasMin: 3,
  diasMax: 4,
  actualizado: "",
  secciones: [
    { id: "como", icono: "🛍️", titulo: "Cómo comprar",
      texto: "1. Elige tus productos y tu talla en la tienda y agrégalos a tu pedido.\n2. Envía tu pedido por WhatsApp con el botón «Solicitar pedido».\n3. Te confirmamos disponibilidad, valor total y forma de pago.\n4. Cuando tu pago está confirmado, tu pedido queda CONFIRMADO y entra en la próxima fecha de pedidos." },
    { id: "entrega", icono: "🚚", titulo: "Tiempos de entrega",
      texto: "Los pedidos se realizan todos los {dia}. Todo pedido confirmado hasta el día anterior entra en la fecha de pedidos de ese {dia}.\n\nLa entrega toma de {min} a {max} días hábiles después de la confirmación del pedido. Los días hábiles son de lunes a viernes; no cuentan sábados, domingos ni festivos.\n\nSi tu pedido se confirma el mismo {dia} o después, entra en la fecha de pedidos de la semana siguiente. Te avisaremos por WhatsApp cuando tu pedido vaya en camino." },
    { id: "pagos", icono: "💳", titulo: "Pagos",
      texto: "Te indicamos los medios de pago disponibles por WhatsApp al confirmar tu pedido. El pedido se procesa únicamente cuando el pago está confirmado. Guarda tu comprobante; puedes enviarlo en el chat de tu pedido." },
    { id: "envios", icono: "📦", titulo: "Envíos",
      texto: "El valor del envío depende de tu ciudad y se informa antes de confirmar el pedido. Verifica que tu dirección, barrio y número de contacto estén completos para evitar retrasos. Si la transportadora no logra entregar por datos incorrectos, el nuevo envío corre por cuenta del cliente." },
    { id: "tallas", icono: "📏", titulo: "Tallas",
      texto: "Usa la guía de tallas de la tienda: mide tu pie en centímetros y compáralo con la tabla. Si tienes dudas, escríbenos antes de pedir y te asesoramos para que aciertes con tu talla." },
    { id: "cambios", icono: "🔄", titulo: "Cambios y devoluciones",
      texto: "Aceptamos cambios por talla o referencia dentro de los 5 días hábiles siguientes a la entrega, sujeto a disponibilidad. El producto debe estar sin uso, limpio y en su empaque original. Los costos de envío del cambio corren por cuenta del cliente, salvo que el error sea nuestro.\n\nComo compra a distancia, tienes derecho de retracto dentro de los 5 días hábiles siguientes a la entrega (Ley 1480 de 2011): el producto debe devolverse en las mismas condiciones en que lo recibiste y los costos de transporte de la devolución los asume el cliente." },
    { id: "garantia", icono: "🛡️", titulo: "Garantía",
      texto: "Si tu producto llega con un defecto de fabricación, escríbenos dentro de los 5 días siguientes a la entrega con fotos del producto y lo solucionamos con cambio o reparación. La garantía no cubre desgaste normal por uso, mal uso ni daños por lavado inadecuado." },
    { id: "privacidad", icono: "🔒", titulo: "Privacidad de tus datos",
      texto: "Tus datos (nombre, teléfono y dirección) se usan solo para gestionar tu pedido y tu envío, de acuerdo con la Ley 1581 de 2012. No los vendemos ni los compartimos con terceros distintos a la transportadora. Puedes pedirnos que los actualicemos o eliminemos cuando quieras." },
  ],
};

/** Reemplaza {dia}, {min}, {max}, {tienda} en los textos */
export function textoPolitica(t: string, p: Politicas, tienda = "") {
  return t.replace(/\{dia\}/g, DIAS[p.diaPedidos] || "lunes").replace(/\{min\}/g, String(p.diasMin)).replace(/\{max\}/g, String(p.diasMax)).replace(/\{tienda\}/g, tienda);
}

const habil = (d: Date) => d.getDay() !== 0 && d.getDay() !== 6;
function sumarHabiles(d: Date, n: number) {
  const r = new Date(d);
  while (n > 0) { r.setDate(r.getDate() + 1); if (habil(r)) n--; }
  return r;
}
/** Si confirmas hoy: cuándo se realiza el pedido y entre qué fechas llega (sin contar festivos) */
export function estimarEntrega(p: Politicas, hoy = new Date()) {
  const d = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  let falta = (p.diaPedidos - d.getDay() + 7) % 7;
  if (falta === 0) falta = 7; // confirmado el mismo día de pedidos: entra la semana siguiente
  const pedido = new Date(d); pedido.setDate(d.getDate() + falta);
  return { pedido, desde: sumarHabiles(pedido, p.diasMin), hasta: sumarHabiles(pedido, p.diasMax) };
}

const txt = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[\u0000-\u0008\u000b-\u001f]/g, " ").trim().slice(0, max) : "");
const ent = (v: unknown, min: number, max: number, d: number) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(Math.max(n, min), max) : d; };

export function limpiarPoliticas(v: unknown): Politicas {
  const m = (v && typeof v === "object" ? v : {}) as Partial<Politicas>;
  const d = POLITICAS_DEFAULT;
  const diasMin = ent(m.diasMin, 1, 30, d.diasMin);
  const secciones = Array.isArray(m.secciones)
    ? m.secciones.slice(0, 20).map((s, i) => ({ id: txt(s?.id, 30).replace(/[^\w-]/g, "") || `s${i}`, icono: txt(s?.icono, 8), titulo: txt(s?.titulo, 80), texto: txt(s?.texto, 3000) })).filter((s) => s.titulo || s.texto)
    : d.secciones;
  return {
    activo: typeof m.activo === "boolean" ? m.activo : d.activo,
    diaPedidos: ent(m.diaPedidos, 0, 6, d.diaPedidos),
    diasMin, diasMax: Math.max(ent(m.diasMax, 1, 30, d.diasMax), diasMin),
    actualizado: txt(m.actualizado, 30),
    secciones,
  };
}
