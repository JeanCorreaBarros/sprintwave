import "server-only";
import { sesion } from "./guard";
import { getProductosPrivados } from "./store";

/** Precio de la tienda del proveedor, por producto (y por talla si cambia) */
export type PreciosTienda = Record<string, { tienda: number; antes: number | null; tallas: Record<string, number> }>;

/**
 * Solo para el dueño (master) conectado: el precio original de la tienda para verlo junto al suyo.
 * Para cualquier otra persona devuelve null y esos datos NUNCA se envían al navegador.
 */
export async function preciosTiendaAdmin(): Promise<PreciosTienda | null> {
  const s = await sesion();
  if (!s?.master) return null;
  const out: PreciosTienda = {};
  for (const p of (await getProductosPrivados()).productos)
    out[p.id] = { tienda: p.precio, antes: p.precioAntes, tallas: Object.fromEntries(p.tallas.map((t) => [t.talla, t.precio])) };
  return out;
}

/** Si el que abre la tienda es un vendedor conectado: su ID (sus links para compartir llevan ?v=ID) */
export async function miVendedor(): Promise<string | undefined> {
  return (await sesion())?.vendedor;
}
/** ¿El que abre la tienda es el dueño (master) con sesión iniciada? */
export async function esMaster(): Promise<boolean> {
  return !!(await sesion())?.master;
}
