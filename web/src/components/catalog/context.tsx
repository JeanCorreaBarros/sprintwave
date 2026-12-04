"use client";
import { createContext, useContext } from "react";
import type { AjustesPublicos, Producto } from "@/lib/types";

export type View = "home" | "shop" | "sizes" | "bag";

export type Ctx = {
  productos: Producto[];
  byId: Record<string, Producto>;
  A: AjustesPublicos;
  CM: Record<string, number>;
  view: View;
  go: (v: View, opts?: { brand?: string; promo?: boolean }) => void;
  openProduct: (id: string) => void;
  openQuick: (id: string) => void;
  /** Hace volar la foto desde `from` hasta la bolsa y luego agrega el producto */
  flyToCart: (from: HTMLElement | null, id: string, talla: string, origen?: HTMLElement | null) => void;
  toast: (msg: string) => void;
  productLink: (id: string) => string;
};

export const CatalogCtx = createContext<Ctx | null>(null);
export const useCatalog = () => {
  const c = useContext(CatalogCtx);
  if (!c) throw new Error("CatalogCtx");
  return c;
};
