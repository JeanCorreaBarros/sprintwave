"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";

export type CartItem = { id: string; talla: string; qty: number };
import { CLIENTE_VACIO, type Cliente } from "./cliente";
export type { Cliente };

type CartState = {
  items: CartItem[];
  cliente: Cliente;
  miTalla: string | null;
  bump: number; // cambia cada vez que algo "aterriza" en la bolsa
  add: (id: string, talla: string) => void;
  setQty: (i: number, qty: number) => void;
  remove: (i: number) => void;
  clear: () => void;
  setCliente: (c: Partial<Cliente>) => void;
  setMiTalla: (t: string | null) => void;
  doBump: () => void;
};

function clienteGuardado(): Partial<Cliente> {
  try { return JSON.parse(localStorage.getItem("mi-cliente") || "{}"); } catch { return {}; }
}
/** Cada catálogo guarda su bolsa aparte: tenis usa "catalogo-v2" (como siempre), los demás "bolsa-<id>" */
export function usarBolsaDe(catalogo: string) {
  useCart.persist.setOptions({ name: catalogo === "tenis" ? "catalogo-v2" : `bolsa-${catalogo}` });
  useCart.setState({ items: [], miTalla: null });
  return useCart.persist.rehydrate();
}

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      cliente: { ...CLIENTE_VACIO },
      miTalla: null,
      bump: 0,
      add: (id, talla) => set((s) => {
        const i = s.items.findIndex((x) => x.id === id && x.talla === talla);
        if (i >= 0) return { items: s.items.map((x, k) => (k === i ? { ...x, qty: x.qty + 1 } : x)) };
        return { items: [...s.items, { id, talla, qty: 1 }] };
      }),
      setQty: (i, qty) => set((s) => ({ items: qty <= 0 ? s.items.filter((_, k) => k !== i) : s.items.map((x, k) => (k === i ? { ...x, qty } : x)) })),
      remove: (i) => set((s) => ({ items: s.items.filter((_, k) => k !== i) })),
      clear: () => set({ items: [] }),
      setCliente: (c) => set((s) => {
        const cliente = { ...s.cliente, ...c };
        try { localStorage.setItem("mi-cliente", JSON.stringify(cliente)); } catch {}
        return { cliente };
      }),
      setMiTalla: (t) => set({ miTalla: t }),
      doBump: () => set((s) => ({ bump: s.bump + 1 })),
    }),
    { name: "catalogo-v2", skipHydration: true,
      // datos guardados de versiones anteriores (sin celular) se completan con los campos nuevos
      // los datos del cliente se comparten entre catálogos (cada catálogo tiene su propia bolsa)
      merge: (p, cur) => ({ ...cur, ...(p as object), cliente: { ...CLIENTE_VACIO, ...((p as { cliente?: object })?.cliente || {}), ...clienteGuardado() } }),
      partialize: (s) => ({ items: s.items, cliente: s.cliente, miTalla: s.miTalla }) },
  ),
);
