import type { Genero, Producto } from "./types";

export const GENEROS: Genero[] = ["mujer", "hombre", "unisex"];

/**
 * Género calculado solo: primero por las palabras del nombre/descripción (dama, hombre…),
 * y si no dice nada, por las tallas que maneja la referencia.
 */
export function generoAuto(p: Pick<Producto, "nombre" | "descripcion" | "tallas">): Genero {
  const t = `${p.nombre} ${p.descripcion}`.toLowerCase();
  const m = /\b(mujer|dama|damas|femenin[oa])\b/.test(t), h = /\b(hombre|caballero|masculin[oa])\b/.test(t);
  if (m && !h) return "mujer";
  if (h && !m) return "hombre";
  const n = p.tallas.map((x) => parseFloat(x.talla)).filter((x) => x >= 20 && x <= 50);
  if (!n.length) return "unisex";
  const min = Math.min(...n), max = Math.max(...n);
  if (max <= 38) return "mujer";
  if (min >= 40) return "hombre";
  return "unisex";
}

/** Solo deja valores válidos (id de producto → género) */
export function limpiarGeneros(v: unknown): Record<string, Genero> {
  const out: Record<string, Genero> = {};
  if (v && typeof v === "object")
    for (const [k, g] of Object.entries(v as Record<string, unknown>))
      if (k.length <= 120 && GENEROS.includes(g as Genero)) out[k] = g as Genero;
  return out;
}
