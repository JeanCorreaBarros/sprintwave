// Portada (hero) del catálogo: una o varias diapositivas, con diseño y efecto configurables desde el panel.

export type AccionSlide = "tienda" | "promo" | "tallas" | "marca" | "producto";
export type Slide = {
  id: string;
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
  id: Math.random().toString(36).slice(2, 10), imagen: "", titulo: "NUEVA\nCOLECCIÓN", texto: "", boton: "Ver colección",
  accion: "tienda", valor: "", alinear: "izq", oscuro: 45, tallas: false, ...p,
});

const s = (v: unknown, n: number) => String(v ?? "").slice(0, n);
const uno = <T extends string>(v: unknown, ok: readonly T[], d: T): T => (ok.includes(v as T) ? (v as T) : d);
const IMG_OK = /^\/media\/(hero|img|ai)\/[\w.-]+\.(webp|png|jpe?g)(\?v=\d+)?$/i;

/** Limpia lo que llega del panel antes de guardarlo */
export function limpiarPortada(raw: unknown): Portada {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const slides = (Array.isArray(r.slides) ? r.slides : []).slice(0, 8).map((x: Record<string, unknown>) => nuevaSlide({
    id: s(x.id, 12).replace(/[^\w]/g, "") || Math.random().toString(36).slice(2, 10),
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
