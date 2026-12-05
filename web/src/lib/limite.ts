import "server-only";

/**
 * IP del visitante. Con Cloudflare o un proxy (nginx/Caddy) se usa la que ellos ponen;
 * de X-Forwarded-For se toma la ÚLTIMA (la agrega tu proxy; las primeras las puede inventar cualquiera).
 */
export function ipCliente(req: Request) {
  const h = req.headers;
  const xff = (h.get("x-forwarded-for") || "").split(",").map((x) => x.trim()).filter(Boolean);
  return (h.get("cf-connecting-ip") || h.get("x-real-ip") || xff[xff.length - 1] || "local").slice(0, 64);
}

/** Contadores en memoria por ventana de tiempo (límites anti-abuso) */
type G = { m: Map<string, number[]> };
const g = globalThis as unknown as { __limite?: G };
const S: G = (g.__limite ??= { m: new Map() });

function limpiar() {
  if (S.m.size < 20000) return;
  const ahora = Date.now();
  for (const [k, v] of S.m) if (!v.length || ahora - v[v.length - 1] > 3600e3) S.m.delete(k);
  if (S.m.size > 20000) S.m.clear(); // inundación: se reinicia antes que llenar la memoria
}
/** Cuántas veces pasó en la ventana (sin sumar) */
export function cuantas(llave: string, ventanaMs: number) {
  const ahora = Date.now();
  const v = (S.m.get(llave) || []).filter((t) => ahora - t < ventanaMs);
  if (v.length) S.m.set(llave, v); else S.m.delete(llave);
  return v.length;
}
/** Suma una vez y devuelve el total en la ventana */
export function sumar(llave: string, ventanaMs: number) {
  limpiar();
  const ahora = Date.now();
  const v = (S.m.get(llave) || []).filter((t) => ahora - t < ventanaMs);
  v.push(ahora);
  S.m.set(llave, v.slice(-500));
  return v.length;
}
/** true si todavía se permite (y lo cuenta) */
export function permitir(llave: string, max: number, ventanaMs: number) {
  if (cuantas(llave, ventanaMs) >= max) return false;
  sumar(llave, ventanaMs);
  return true;
}
export const borrar = (llave: string) => S.m.delete(llave);
