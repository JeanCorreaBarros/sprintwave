"use client";
import { AnimatePresence, motion } from "motion/react";
import { RotateCcw, X } from "lucide-react";
import { useEffect, useState } from "react";
import { money } from "@/lib/format";
import { aplicarPrecios, reglaPara, describirRegla, type AjusteProducto } from "@/lib/pricing";
import type { ProductoPrivado } from "@/lib/types";
import { costoPar, useAdmin } from "./AdminData";
import { PoliticaEditor } from "./PoliticaEditor";
import { Btn, Field, inputCls, Segmented, Switch } from "./ui";

type Modo = "reglas" | "ajuste" | "fijo";

/** Ventana para personalizar el precio de UN producto */
export function ProductPriceEditor({ p, onClose }: { p: ProductoPrivado | null; onClose: () => void }) {
  const { A, save, toast } = useAdmin();
  const [modo, setModo] = useState<Modo>("reglas");
  const [aj, setAj] = useState<AjusteProducto>({});
  const [ownPromo, setOwnPromo] = useState(false);
  useEffect(() => {
    if (!p || !A) return;
    const cur = A.preciosProducto?.[p.id] || {};
    setAj(cur);
    setModo(cur.precioFijo ? "fijo" : cur.tipo ? "ajuste" : "reglas");
    setOwnPromo(!!cur.promo);
  }, [p, A]);
  if (!A) return null;

  const clean = (): AjusteProducto => {
    const out: AjusteProducto = {};
    if (modo === "ajuste") { out.tipo = aj.tipo || "fijo"; out.monto = aj.monto ?? 0; }
    if (modo === "fijo" && aj.precioFijo) out.precioFijo = aj.precioFijo;
    if (ownPromo) out.promo = aj.promo || A.politicaPromo;
    return out;
  };
  const cfgPreview = p ? { ...A, preciosProducto: { ...A.preciosProducto, [p.id]: clean() } } : A;
  const r = p ? aplicarPrecios(p, cfgPreview) : null;
  const costo6 = p ? costoPar(p.precio, A, true, p.fuente) : 0;
  const costo1 = p ? costoPar(p.precio, A, false, p.fuente) : 0;
  const regla = p ? reglaPara(p, A.reglasPrecio || []) : undefined;

  const persist = async (value: AjusteProducto | null) => {
    if (!p) return;
    const next = { ...A.preciosProducto };
    if (value && Object.keys(value).length) next[p.id] = value; else delete next[p.id];
    await save({ preciosProducto: next });
    toast(value ? "Precio del producto guardado ✔" : "El producto vuelve a las reglas generales");
    onClose();
  };

  return (
    <AnimatePresence>
      {p && r && (
        <motion.div className="fixed inset-0 z-50 flex justify-end" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div className="absolute inset-0 bg-black/40" onClick={onClose} />
          <motion.aside className="relative flex h-full w-full max-w-md flex-col overflow-y-auto bg-white shadow-2xl"
            initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "spring", damping: 30, stiffness: 300 }}>
            <div className="flex items-center gap-3 border-b border-neutral-100 p-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.imagenes[0]} alt="" className="size-14 rounded-xl object-cover" />
              <div className="flex-1"><b className="block">{p.nombre}</b><span className="text-sm text-neutral-500">{p.marca} · tienda {money(p.precio)}{p.precioAntes ? ` (antes ${money(p.precioAntes)})` : ""}</span></div>
              <button onClick={onClose} aria-label="Cerrar" className="grid size-9 place-items-center rounded-full hover:bg-neutral-100"><X size={18} /></button>
            </div>
            <div className="grid gap-5 p-5">
              <Field label="¿Cómo calculo el precio?">
                <Segmented id="pp-modo" value={modo} onChange={setModo} options={[["reglas", "Reglas generales"], ["ajuste", "Subir / bajar"], ["fijo", "Precio fijo"]]} />
              </Field>
              {modo === "reglas" && <p className="-mt-2 text-sm text-neutral-500">{regla ? <>Se aplica: <b>{describirRegla(regla)}</b></> : "Ninguna regla aplica: precio de la tienda."}</p>}
              {modo === "ajuste" && (
                <div className="-mt-2 flex items-center gap-2">
                  <input type="number" step={aj.tipo === "pct" ? 1 : 1000} value={aj.monto ?? 0} onChange={(e) => setAj({ ...aj, monto: +e.target.value })} className={inputCls} />
                  <Segmented id="pp-tipo" value={aj.tipo || "fijo"} onChange={(tipo) => setAj({ ...aj, tipo })} options={[["fijo", "$"], ["pct", "%"]]} />
                </div>
              )}
              {modo === "fijo" && (
                <input type="number" step={1000} value={aj.precioFijo ?? ""} placeholder="Ej: 120000" onChange={(e) => setAj({ ...aj, precioFijo: +e.target.value })} className={`${inputCls} -mt-2`} />
              )}

              <div className="rounded-xl border border-neutral-200 p-4">
                <Switch on={ownPromo} onChange={setOwnPromo} label="Descuento propio para este producto" />
                {ownPromo ? <div className="mt-3"><PoliticaEditor compact value={aj.promo || A.politicaPromo} onChange={(promo) => setAj({ ...aj, promo })} /></div>
                  : <p className="mt-2 text-xs text-neutral-500">Usa la política general ({A.politicaPromo.modo}).</p>}
              </div>

              <motion.div layout className="grid grid-cols-3 gap-2 rounded-2xl bg-neutral-950 p-4 text-white">
                <div><span className="text-[11px] text-white/60">Cliente paga</span><motion.b key={r.precio} initial={{ y: -6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="block text-lg">{money(r.precio)}</motion.b>{r.precioAntes && <s className="text-xs text-white/50">{money(r.precioAntes)}</s>}</div>
                <div><span className="text-[11px] text-white/60">Margen 6+ pares</span><b className={`block text-lg ${r.precio - costo6 < 0 ? "text-red-400" : "text-emerald-400"}`}>{money(r.precio - costo6)}</b><span className="text-[11px] text-white/50">costo {money(costo6)}</span></div>
                <div><span className="text-[11px] text-white/60">Margen 1–5 pares</span><b className={`block text-lg ${r.precio - costo1 < 0 ? "text-red-400" : "text-emerald-400"}`}>{money(r.precio - costo1)}</b><span className="text-[11px] text-white/50">costo {money(costo1)}</span></div>
              </motion.div>
            </div>
            <div className="mt-auto grid grid-cols-2 gap-2 border-t border-neutral-100 p-4">
              <Btn variant="ghost" onClick={() => persist(null)}><RotateCcw size={15} />Quitar personalizado</Btn>
              <Btn variant="green" onClick={() => persist(clean())}>Guardar</Btn>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
