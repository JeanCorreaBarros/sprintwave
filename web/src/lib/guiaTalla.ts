import type { GuiaTalla } from "./types";

export const GUIA_TALLA_DEFAULT: GuiaTalla = {
  pasos: [
    "Pon una hoja en el piso, pegada a la pared.",
    "Párate descalzo con el talón contra la pared.",
    "Marca con un lápiz la punta de tu dedo más largo.",
    "Mide de la pared a la marca: ese es tu largo en cm.",
  ],
  banner: true,
  bannerTitulo: "¿No sabes tu talla?",
  bannerTexto: "Mídela en 1 minuto con una hoja y una regla. Te decimos tu talla exacta.",
  alerta: true,
  alertaTexto: "Antes de enviar tu pedido, confirma que elegiste bien. Así evitas cambios y demoras.",
};

const txt = (v: unknown, max: number, d: string) => (typeof v === "string" ? v.replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max) : d);

/** Limpia lo que llega del panel */
export function limpiarGuiaTalla(v: unknown): GuiaTalla {
  const g = (v && typeof v === "object" ? v : {}) as Partial<GuiaTalla>;
  const d = GUIA_TALLA_DEFAULT;
  const pasos = Array.isArray(g.pasos) ? d.pasos.map((p, i) => txt(g.pasos![i], 90, p) || p) : d.pasos;
  return {
    pasos,
    banner: typeof g.banner === "boolean" ? g.banner : d.banner,
    bannerTitulo: txt(g.bannerTitulo, 50, d.bannerTitulo) || d.bannerTitulo,
    bannerTexto: txt(g.bannerTexto, 140, d.bannerTexto),
    alerta: typeof g.alerta === "boolean" ? g.alerta : d.alerta,
    alertaTexto: txt(g.alertaTexto, 160, d.alertaTexto),
  };
}

/** Talla sugerida para un largo de pie (la primera cuya plantilla alcanza) */
export const tallaPara = (tabla: [string, number][], cm: number) =>
  cm > 0 ? tabla.find(([, c]) => c >= cm - 0.05)?.[0] ?? null : null;
