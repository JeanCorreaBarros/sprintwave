"use client";
import { createContext, useContext } from "react";
import type { AjustesPublicos, CatalogoPublico, Producto } from "@/lib/types";

export type View = "home" | "shop" | "sizes" | "bag";

export type Ctx = {
  productos: Producto[];
  byId: Record<string, Producto>;
  A: AjustesPublicos;
  CM: Record<string, number>;
  view: View;
  go: (v: View, opts?: { brand?: string; promo?: boolean; cat?: string }) => void;
  openProduct: (id: string) => void;
  openQuick: (id: string) => void;
  /** Hace volar la foto desde `from` hasta la bolsa y luego agrega el producto */
  flyToCart: (from: HTMLElement | null, id: string, talla: string, origen?: HTMLElement | null) => void;
  toast: (msg: string) => void;
  productLink: (id: string) => string;
  /** catálogo que se está viendo (tenis, ropa…) y los demás activos */
  catalogo: CatalogoPublico;
  catalogos: CatalogoPublico[];
  /** "" para tenis, "/c/ropa" para los demás */
  base: string;
  /** "1 par" / "3 pares" en tenis, "1 artículo" / "3 artículos" en los demás */
  uni: (n: number) => string;
  /** en las páginas por ciudad (/tenis/barranquilla) */
  ciudad?: string;
  /** solo si el dueño está conectado: precio original de la tienda (nunca llega a un cliente) */
  /** el dueño con sesión iniciada (herramientas como "Crear imagen") */
  master: boolean;
  /** ID del vendedor conectado (sus links llevan ?v=ID) */
  vendedor?: string;
  preciosTienda: import("@/lib/preciosAdmin").PreciosTienda | null;
};

export const CatalogCtx = createContext<Ctx | null>(null);
export const useCatalog = () => {
  const c = useContext(CatalogCtx);
  if (!c) throw new Error("CatalogCtx");
  return c;
};
