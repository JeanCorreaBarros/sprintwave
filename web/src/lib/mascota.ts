// Mascota de la tienda: personaje animado abajo que le habla al cliente (bienvenida, promos, tallas…)
export type AccionMascota = "" | "tienda" | "promo" | "tallas" | "whatsapp";
export type MensajeMascota = { texto: string; accion: AccionMascota };
export type Mascota = {
  activo: boolean;
  imagen: string;          // /mascota.webp (incluida) o /media/mascota.xxx (la que subas)
  nombre: string;          // se muestra arriba de la burbuja
  mensajes: MensajeMascota[];
  cada: number;            // segundos entre mensajes
  lado: "izq" | "der";
};

export const ACCIONES: [AccionMascota, string][] = [["", "Nada (solo el mensaje)"], ["tienda", "Abrir la tienda"], ["promo", "Ver promociones"], ["tallas", "Guía de tallas"], ["whatsapp", "Escribir por WhatsApp"]];

export const MASCOTA_DEFAULT: Mascota = {
  activo: true,
  imagen: "/mascota.webp",
  nombre: "Whastock Bear",
  cada: 14,
  lado: "izq",
  mensajes: [
    { texto: "¡Hola! 👋 Bienvenido a {tienda}. ¿Te ayudo a encontrar lo que buscas?", accion: "tienda" },
    { texto: "🔥 Hay {promos} referencias en promoción. ¡Míralas antes de que se agoten!", accion: "promo" },
    { texto: "📏 ¿No sabes tu talla? Te ayudo a medirla en 1 minuto.", accion: "tallas" },
    { texto: "💬 ¿Dudas? Escríbenos por WhatsApp y te asesoramos al instante.", accion: "whatsapp" },
  ],
};

const OPC_CADA = [8, 10, 14, 20, 30, 45, 60];
export { OPC_CADA };

const txt = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max) : "");

/** Limpia lo que llega del panel */
export function limpiarMascota(v: unknown): Mascota {
  const m = (v && typeof v === "object" ? v : {}) as Partial<Mascota>;
  const d = MASCOTA_DEFAULT;
  const img = typeof m.imagen === "string" && (m.imagen === "/mascota.webp" || /^\/media\/mascota\.(png|jpe?g|webp)(\?v=\d+)?$/.test(m.imagen)) ? m.imagen : d.imagen;
  const mensajes = Array.isArray(m.mensajes)
    ? m.mensajes.slice(0, 12).map((x) => ({ texto: txt(x?.texto, 160), accion: (ACCIONES.some(([a]) => a === x?.accion) ? x.accion : "") as AccionMascota })).filter((x) => x.texto)
    : d.mensajes;
  return {
    activo: typeof m.activo === "boolean" ? m.activo : d.activo,
    imagen: img,
    nombre: txt(m.nombre, 30),
    mensajes,
    cada: OPC_CADA.includes(Number(m.cada)) ? Number(m.cada) : d.cada,
    lado: m.lado === "der" ? "der" : "izq",
  };
}
