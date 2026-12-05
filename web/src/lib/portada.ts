// Portada (hero) del catálogo: una o varias diapositivas, con diseño y efecto configurables desde el panel.

export type AccionSlide = "tienda" | "promo" | "tallas" | "marca" | "producto";
/**
 * foto: una foto de fondo con texto (usa el diseño general de la portada)
 * promos: banner automático con los productos en promoción y el mayor % de descuento
 * producto: un producto estrella con su precio y descuento
 * figura: una imagen recortada (PNG, ej. tu mascota) flotando sobre un color
 */
export type TipoSlide = "foto" | "promos" | "producto" | "figura";
export const TIPOS_SLIDE: TipoSlide[] = ["foto", "promos", "producto", "figura"];
export type Slide = {
  id: string;
  tipo: TipoSlide;
  fondo: string;           // color de fondo (#rrggbb) para promos, producto y figura
  imagen: string;          // /media/hero/... (subida) o /media/img/... (foto de producto); vacío = foto automática
  titulo: string;          // Enter = salto de línea
  texto: string;
  boton: string;
  accion: AccionSlide;
  valor: string;           // marca o id de producto según la acción
  alinear: "izq" | "centro" | "der";
  oscuro: number;          // 0–90: qué tan oscura la capa sobre la foto
  tallas: boolean;         // mostrar botón "¿Cuál es mi talla?"
};
export type DisenoPortada = "completo" | "dividido" | "centrado" | "compacto";
export type Portada = {
  diseno: DisenoPortada;
  altura: "normal" | "alta" | "pantalla";
  efecto: "deslizar" | "desvanecer" | "zoom";
  autoplay: number;        // segundos entre diapositivas; 0 = manual
  slides: Slide[];
};

export const PORTADA_DEFAULT: Portada = { diseno: "completo", altura: "normal", efecto: "deslizar", autoplay: 6, slides: [] };

export const nuevaSlide = (p: Partial<Slide> = {}): Slide => ({
  id: Math.random().toString(36).slice(2, 10), tipo: "foto", fondo: "", imagen: "", titulo: "NUEVA\nCOLECCIÓN", texto: "", boton: "Ver colección",
  accion: "tienda", valor: "", alinear: "izq", oscuro: 45, tallas: false, ...p,
});

const s = (v: unknown, n: number) => String(v ?? "").slice(0, n);
const uno = <T extends string>(v: unknown, ok: readonly T[], d: T): T => (ok.includes(v as T) ? (v as T) : d);
const IMG_OK = /^(\/media\/(hero|img|ai)\/[\w.-]+\.(webp|png|jpe?g)|\/media\/mascota\.(webp|png|jpe?g)|\/mascota\.webp)(\?v=\d+)?$/i;

/** Limpia lo que llega del panel antes de guardarlo */
export function limpiarPortada(raw: unknown): Portada {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const slides = (Array.isArray(r.slides) ? r.slides : []).slice(0, 8).map((x: Record<string, unknown>) => nuevaSlide({
    id: s(x.id, 12).replace(/[^\w]/g, "") || Math.random().toString(36).slice(2, 10),
    tipo: uno(x.tipo, TIPOS_SLIDE, "foto"),
    fondo: /^#[0-9a-f]{6}$/i.test(String(x.fondo || "")) ? String(x.fondo) : "",
    imagen: IMG_OK.test(String(x.imagen || "")) ? String(x.imagen) : "",
    titulo: s(x.titulo, 80), texto: s(x.texto, 160), boton: s(x.boton, 30),
    accion: uno(x.accion, ["tienda", "promo", "tallas", "marca", "producto"] as const, "tienda"),
    valor: s(x.valor, 120),
    alinear: uno(x.alinear, ["izq", "centro", "der"] as const, "izq"),
    oscuro: Math.max(0, Math.min(90, Math.round(Number(x.oscuro) || 0))),
    tallas: !!x.tallas,
  }));
  return {
    diseno: uno(r.diseno, ["completo", "dividido", "centrado", "compacto"] as const, "completo"),
    altura: uno(r.altura, ["normal", "alta", "pantalla"] as const, "normal"),
    efecto: uno(r.efecto, ["deslizar", "desvanecer", "zoom"] as const, "deslizar"),
    autoplay: Math.max(0, Math.min(30, Math.round(Number(r.autoplay) || 0))),
    slides,
  };
}

/** Reemplaza {descuento} (mayor % de descuento) y {promos} (cuántos productos en promo) */
export const textoSlide = (t: string, d: { descuento: number; promos: number }) =>
  t.replace(/\{descuento\}/g, String(d.descuento)).replace(/\{promos\}/g, String(d.promos));

/** ¿El color es claro? (para poner el texto oscuro encima) */
export function esClaro(hex: string) {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex || "");
  if (!m) return false;
  const [r, g, b] = [m[1], m[2], m[3]].map((x) => parseInt(x, 16));
  return 0.299 * r + 0.587 * g + 0.114 * b > 160;
}
export const FONDOS = ["#111111", "#d7263d", "#ff6b00", "#1f6feb", "#0f9d58", "#7b2ff7", "#ff3e9d", "#f5c400", "#f3f0ea"];
