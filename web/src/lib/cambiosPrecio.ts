import "server-only";
import { escribirSeguro } from "./archivo";
import fs from "node:fs/promises";
import path from "node:path";
import { DATA_DIR } from "./store";
import type { Ajustes, ProductoPrivado } from "./types";
import { avisarAdmin } from "./adminPush";

/** Cambios de precio que trae la tienda en cada escaneo, para que el dueño revise sus precios */
export type TipoCambio = "sin-promo" | "nueva-promo" | "subio" | "bajo" | "supera-fijo";
export type CambioPrecio = {
  k: string; id: string; nombre: string; marca: string; tipo: TipoCambio;
  antes: number; ahora: number; fijo?: number; fecha: string; visto: boolean;
};

const FILE = path.join(DATA_DIR, "cambios-precio.json");
const MAX = 300;

export async function leerCambios(): Promise<CambioPrecio[]> {
  try { return JSON.parse(await fs.readFile(FILE, "utf8")).items || []; } catch { return []; }
}
async function guardar(items: CambioPrecio[]) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await escribirSeguro(FILE, JSON.stringify({ items: items.slice(0, MAX) }));
}
export async function marcarVistos(k?: string) {
  await guardar((await leerCambios()).map((c) => (!k || c.k === k ? { ...c, visto: true } : c)));
}
export async function borrarCambios() { await guardar([]); }

const enPromo = (p: Pick<ProductoPrivado, "precio" | "precioAntes">) => !!p.precioAntes && p.precioAntes > p.precio;

/** Compara el escaneo anterior con el nuevo */
export function detectarCambios(viejos: ProductoPrivado[], nuevos: ProductoPrivado[], A: Pick<Ajustes, "preciosProducto">): CambioPrecio[] {
  const fecha = new Date().toISOString();
  const antes = new Map(viejos.map((p) => [p.id, p]));
  const out: CambioPrecio[] = [];
  for (const n of nuevos) {
    const v = antes.get(n.id);
    if (!v) continue;
    const base = { id: n.id, nombre: n.nombre, marca: n.marca, antes: v.precio, ahora: n.precio, fecha, visto: false };
    const add = (tipo: TipoCambio, extra: Partial<CambioPrecio> = {}) => out.push({ ...base, ...extra, tipo, k: `${n.id}-${tipo}-${Date.now()}-${out.length}` });
    if (enPromo(v) && !enPromo(n)) add("sin-promo");
    else if (!enPromo(v) && enPromo(n)) add("nueva-promo");
    else if (n.precio > v.precio) add("subio");
    else if (n.precio < v.precio) add("bajo");
    const fijo = A.preciosProducto?.[n.id]?.precioFijo;
    if (fijo && fijo > 0 && n.precio > fijo && !(v.precio > fijo)) add("supera-fijo", { fijo });
  }
  return out;
}

/** Guarda los cambios y avisa al celular del dueño (si activó los avisos de precios) */
export async function registrarCambios(nuevos: CambioPrecio[]) {
  if (!nuevos.length) return;
  await guardar([...nuevos, ...(await leerCambios())]);
  const n = (t: TipoCambio) => nuevos.filter((c) => c.tipo === t).length;
  const partes = [
    n("supera-fijo") && `⚠️ ${n("supera-fijo")} superan tu precio fijo`,
    n("sin-promo") && `${n("sin-promo")} salieron de promo`,
    n("nueva-promo") && `${n("nueva-promo")} entraron en promo`,
    n("subio") && `${n("subio")} subieron`,
    n("bajo") && `${n("bajo")} bajaron`,
  ].filter(Boolean);
  await avisarAdmin("precios", `🏷️ La tienda cambió ${nuevos.length} precio${nuevos.length === 1 ? "" : "s"}`, partes.join(" · "), "/admin/precios");
}
