"use client";
import { AnimatePresence, motion } from "motion/react";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { Ajustes, ProductoPrivado } from "@/lib/types";

export type CatalogoMio = { id: string; nombre: string; tipo: "tenis" | "manual"; icono: string; activo: boolean; logo: string; whatsappVisible: string };
export type Yo = { uid: string; master: boolean; /** ID del vendedor si quien entró es un vendedor */ vendedor?: string; nombre: string; usuario: string; catalogos: CatalogoMio[]; tienda: { nombre: string; logo: string; whatsappVisible: string; instagram: string } };
export type AjustesPanel = Ajustes & { openaiConfigurada: boolean; openaiDesdeEnv: boolean; openaiKeyFinal: string; sitio?: string };

type Data = {
  /** quién está conectado (null mientras carga) */
  yo: Yo | null;
  recargarYo: () => Promise<void>;
  A: AjustesPanel | null;
  productos: ProductoPrivado[];
  actualizado: string | null;
  reload: () => Promise<void>;
  save: (patch: Partial<Ajustes> & { borrarOpenaiKey?: boolean }) => Promise<AjustesPanel>;
  toast: (m: string, kind?: "ok" | "err") => void;
};
const Ctx = createContext<Data | null>(null);
export const useAdmin = () => { const c = useContext(Ctx); if (!c) throw new Error("AdminData"); return c; };

export async function api<T = unknown>(url: string, body?: unknown, method?: string): Promise<T> {
  const r = await fetch(url, body !== undefined
    ? { method: method || "POST", headers: body instanceof FormData ? undefined : { "Content-Type": "application/json" }, body: body instanceof FormData ? body : JSON.stringify(body) }
    : { method: method || "GET" });
  if (r.status === 401) { location.href = "/admin/login"; throw new Error("Sesión vencida"); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || `Error ${r.status}`);
  return j as T;
}

export function AdminDataProvider({ children }: { children: ReactNode }) {
  const [yo, setYo] = useState<Yo | null>(null);
  const [A, setA] = useState<AjustesPanel | null>(null);
  const [productos, setProductos] = useState<ProductoPrivado[]>([]);
  const [actualizado, setActualizado] = useState<string | null>(null);
  const [toasts, setToasts] = useState<{ k: number; m: string; kind: string }[]>([]);
  const toast = useCallback((m: string, kind: "ok" | "err" = "ok") => {
    const k = Date.now() + Math.random();
    setToasts((t) => [...t, { k, m, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.k !== k)), 2800);
  }, []);
  const recargarYo = useCallback(async () => { setYo(await api<Yo>("/api/admin/yo")); }, []);
  const reload = useCallback(async () => {
    const quien = await api<Yo>("/api/admin/yo");
    setYo(quien);
    if (!quien.master) return; // los encargados de un catálogo no ven costos, proveedor ni ajustes
    const [a, d] = await Promise.all([api<AjustesPanel>("/api/admin/settings"), api<{ productos: ProductoPrivado[]; actualizado: string | null }>("/api/admin/products")]);
    setA(a); setProductos(d.productos); setActualizado(d.actualizado);
  }, []);
  const save = useCallback(async (patch: Partial<Ajustes>) => {
    const a = await api<AjustesPanel>("/api/admin/settings", patch);
    setA(a); return a;
  }, []);
  useEffect(() => { reload().catch((e) => toast(e.message, "err")); }, [reload, toast]);

  return (
    <Ctx.Provider value={{ yo, recargarYo, A, productos, actualizado, reload, save, toast }}>
      {children}
      <div className="pointer-events-none fixed bottom-6 right-6 z-[100] flex flex-col items-end gap-2">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div key={t.k} layout initial={{ x: 60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 60, opacity: 0 }}
              className={`rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-lg ${t.kind === "err" ? "bg-red-600" : "bg-neutral-900"}`}>{t.m}</motion.div>
          ))}
        </AnimatePresence>
      </div>
    </Ctx.Provider>
  );
}

/** Costo real de un par: precio de la tienda con o sin descuento mayorista */
/** Tu costo por par: el precio de la tienda menos tu descuento mayorista con ESA tienda (cada tienda tiene el suyo) */
export function costoPar(precioTienda: number, A: Pick<Ajustes, "descuentoMayorista" | "descuentoMayorista2">, mayorista: boolean, fuente?: "t1" | "t2") {
  const pct = fuente === "t2" ? A.descuentoMayorista2 || 0 : A.descuentoMayorista || 0;
  return Math.round(precioTienda * (mayorista ? 1 - pct / 100 : 1));
}
