import type { AjustesPublicos, Producto } from "./types";

/** Lo que recibe un vendedor conectado (/api/admin/vendedor): solo datos públicos de la tienda y sus ventas */
export type DatosVendedor = {
  vendedor: { id: string; nombre: string; usuario: string }; dias: number; sitio: string;
  ajustes: AjustesPublicos | null; productos: Producto[];
  ventas: { id: string; fecha: string; estado: string; total: number; pares: number; cliente: string; productos: string }[];
};

/** Link de venta del vendedor: un producto (o toda la tienda) con su ID */
export const linkVenta = (sitio: string, vid: string, productoId?: string) =>
  `${(sitio || location.origin).replace(/\/$/, "")}${productoId ? `/p/${encodeURIComponent(productoId)}` : "/"}?v=${vid}`;
