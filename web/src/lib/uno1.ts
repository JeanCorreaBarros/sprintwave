import "server-only";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { conCandado, escribirSeguro } from "./archivo";
import { generoAuto } from "./genero";
import { ILIMITADO } from "./stockVisible";
// misma carpeta de datos que store.ts (sin importarlo: store.ts usa este archivo)
const DATA_DIR = process.env.DATA_DIR || path.resolve(process.cwd(), "..", "data");
import type { Ajustes, Producto } from "./types";

/**
 * Productos "1.1": los subes desde capturas de tu proveedor (panel → 1.1).
 * PRIVADO: el costo de mayorista y si el proveedor incluye domicilio NUNCA salen a la tienda.
 */
export type ProductoUno1 = {
  id: string;
  nombre: string;
  marca: string;
  tallas: string[];
  /** lo que te cuesta a ti (precio mayorista) — privado */
  costo: number;
  /** el proveedor te lo lleva sin costo — privado */
  domiProveedor: boolean;
  /** precio en la tienda (0 = todavía no se publica) */
  precio: number;
  precioAntes: number | null;
  /** el cliente no paga domicilio en este producto */
  domicilioGratis: boolean;
  imagenes: string[]; // /media/u11/xxx.webp
  activo: boolean;
  creado: string;
  actualizado: string;
};

const FILE = path.join(DATA_DIR, "uno1.json");
export const UNO1_IMG_DIR = path.join(DATA_DIR, "u11");
export const PREFIJO_PUBLICO = "u11-";

export async function getUno1(): Promise<ProductoUno1[]> {
  try { return JSON.parse(await fs.readFile(FILE, "utf8")); } catch { return []; }
}
/** Cambia la lista de a uno (dos guardados al tiempo no se pisan) */
export function cambiarUno1<T>(fn: (l: ProductoUno1[]) => { lista: ProductoUno1[]; r: T } | Promise<{ lista: ProductoUno1[]; r: T }>) {
  return conCandado("uno1", async () => {
    const { lista, r } = await fn(await getUno1());
    await fs.mkdir(DATA_DIR, { recursive: true });
    await escribirSeguro(FILE, JSON.stringify(lista, null, 2));
    return r;
  });
}
export const nuevoIdUno1 = () => crypto.randomBytes(5).toString("hex");

/** Lo que ve el cliente: sin costo ni datos del proveedor. Vacío si el filtro 1.1 está apagado. */
export async function uno1Publicos(a: Pick<Ajustes, "uno1Activo">): Promise<Producto[]> {
  if (a.uno1Activo === false) return [];
  return (await getUno1())
    .filter((p) => p.activo && p.precio > 0 && p.imagenes.length)
    .map((p) => {
      const base = {
        id: PREFIJO_PUBLICO + p.id, nombre: p.nombre, marca: p.marca, modelo: "", descripcion: "",
        precio: p.precio, precioAntes: p.precioAntes,
        tallas: p.tallas.map((t) => ({ talla: t, stock: ILIMITADO, precio: p.precio, precioAntes: p.precioAntes })),
        disponible: p.tallas.length > 0, imagenes: p.imagenes, uno1: true as const, nuevo: p.creado,
        ...(p.domicilioGratis ? { domicilioGratis: true } : {}),
      };
      return { ...base, genero: generoAuto(base) };
    });
}

/** ids públicos (u11-…) de los productos 1.1 con domicilio gratis */
export async function idsDomiGratis() {
  return (await getUno1()).filter((p) => p.domicilioGratis).map((p) => PREFIJO_PUBLICO + p.id);
}
