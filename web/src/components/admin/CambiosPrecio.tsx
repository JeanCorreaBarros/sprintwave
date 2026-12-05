"use client";
import { AnimatePresence, motion } from "motion/react";
import { Check, CheckCheck, Pencil } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { money } from "@/lib/format";
import { aplicarPrecios } from "@/lib/pricing";
import type { ProductoPrivado } from "@/lib/types";
import { useAdmin } from "./AdminData";
import { ProductPriceEditor } from "./ProductPriceEditor";
import { Btn, Card, Pill } from "./ui";

type Cambio = { k: string; id: string; nombre: string; marca: string; tipo: "sin-promo" | "nueva-promo" | "subio" | "bajo" | "supera-fijo";
  antes: number; ahora: number; fijo?: number; fecha: string; visto: boolean };

const TIPO: Record<Cambio["tipo"], [string, "red" | "amber" | "green" | "blue" | "gray"]> = {
  "supera-fijo": ["⚠️ Superó tu precio fijo", "red"],
  "sin-promo": ["Salió de promo", "amber"],
  "nueva-promo": ["Entró en promo", "green"],
  subio: ["Subió", "amber"],
  bajo: ["Bajó", "blue"],
};
export const EVENTO_CAMBIOS = "cambios-precio";

/** Cuántos cambios sin revisar (para el contador del menú) */
export function useCambiosSinVer(activo: boolean, path: string) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!activo) return;
    const cargar = () => fetch("/api/admin/cambios-precio").then((r) => r.json()).then((d) => setN(d.sinVer || 0)).catch(() => {});
    cargar();
    window.addEventListener(EVENTO_CAMBIOS, cargar);
    const t = setInterval(cargar, 5 * 60e3);
    return () => { window.removeEventListener(EVENTO_CAMBIOS, cargar); clearInterval(t); };
  }, [activo, path]);
  return n;
}

/** Lista de cambios que trajo la tienda en los escaneos, para revisar tus precios */
export function CambiosPrecio() {
  const { A, productos } = useAdmin();
  const [items, setItems] = useState<Cambio[] | null>(null);
  const [todos, setTodos] = useState(false);
  const [edit, setEdit] = useState<ProductoPrivado | null>(null);
  const cargar = useCallback(() => fetch("/api/admin/cambios-precio").then((r) => r.json()).then((d) => setItems(d.items || [])), []);
  useEffect(() => { cargar(); }, [cargar]);
  const visto = async (k?: string) => {
    setItems((l) => l?.map((c) => (!k || c.k === k ? { ...c, visto: true } : c)) || l);
    await fetch("/api/admin/cambios-precio", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ k }) });
    window.dispatchEvent(new Event(EVENTO_CAMBIOS));
  };
  if (!items || !A) return null;
  const sinVer = items.filter((c) => !c.visto);
  const lista = (todos ? items : sinVer).slice(0, 60);
  const byId = Object.fromEntries(productos.map((p) => [p.id, p]));

  return (
    <Card title="🔔 Cambios de precio de la tienda"
      right={<div className="flex items-center gap-2">
        {sinVer.length > 0 ? <Pill tone="red">{sinVer.length} sin revisar</Pill> : <Pill tone="green">Todo revisado</Pill>}
        {sinVer.length > 1 && <Btn variant="ghost" onClick={() => visto()}><CheckCheck size={16} />Marcar todo</Btn>}
      </div>}>
      <p className="mb-3 text-[12.5px] text-neutral-500">
        Cada escaneo compara los precios con el anterior. Si la tienda quita la promo, tu producto queda a su precio normal <b>manteniendo lo que tú le subes</b>.
        Si la tienda sube por encima de tu <b>precio fijo</b>, se vende al precio de la tienda para que nunca pierdas.
      </p>
      {!lista.length && <p className="py-3 text-sm text-neutral-500">{items.length ? "No hay cambios sin revisar 👌" : "Aún no hay cambios. Aparecerán después del próximo escaneo."}</p>}
      <div className="grid gap-2">
        <AnimatePresence initial={false}>
          {lista.map((c) => {
            const p = byId[c.id];
            const tuyo = p ? aplicarPrecios(p, A).precio : null;
            const [txt, tone] = TIPO[c.tipo];
            return (
              <motion.div key={c.k} layout initial={{ opacity: 0, y: -6 }} animate={{ opacity: c.visto ? 0.55 : 1, y: 0 }} exit={{ opacity: 0, x: 30 }}
                className={`flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-xl border p-2.5 ${c.tipo === "supera-fijo" && !c.visto ? "border-red-200 bg-red-50" : "border-neutral-200 bg-white"}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {p?.imagenes[0] ? <img src={p.imagenes[0]} alt="" className="size-11 rounded-lg object-cover" /> : <div className="size-11 rounded-lg bg-neutral-100" />}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5"><b className="truncate text-sm">{c.nombre}</b><Pill tone={tone}>{txt}</Pill></div>
                  <div className="text-[12.5px] text-neutral-500">
                    Tienda: <s>{money(c.antes)}</s> → <b className="text-neutral-800">{money(c.ahora)}</b>
                    {c.fijo ? <> · tu precio fijo {money(c.fijo)}</> : null}
                    {tuyo !== null && <> · tu cliente paga <b className="text-emerald-700">{money(tuyo)}</b></>}
                    {!p && <> · ya no está en la tienda</>}
                    <span className="ml-1 text-neutral-400">· {new Date(c.fecha).toLocaleDateString("es-CO", { day: "numeric", month: "short" })}</span>
                  </div>
                </div>
                {p && <Btn variant="ghost" onClick={() => setEdit(p)}><Pencil size={15} />Precio</Btn>}
                {!c.visto && <Btn variant="ghost" onClick={() => visto(c.k)}><Check size={15} />Revisado</Btn>}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
      {items.length > sinVer.length && (
        <button onClick={() => setTodos(!todos)} className="mt-2 text-[12.5px] font-semibold text-neutral-500 underline">{todos ? "Ver solo sin revisar" : `Ver historial (${items.length})`}</button>
      )}
      <ProductPriceEditor p={edit} onClose={() => setEdit(null)} />
    </Card>
  );
}
