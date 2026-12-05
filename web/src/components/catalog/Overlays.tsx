"use client";
import { AnimatePresence, motion } from "motion/react";
import { pocas, txtStockTalla } from "@/lib/stockVisible";
import { ponerActividad } from "./actividad";
import { Check, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useCart } from "@/lib/cart";
import { cmTxt, money } from "@/lib/format";
import type { Producto } from "@/lib/types";
import { Modal } from "../ui/Modal";
import { Ticker, useBagLines } from "./BagView";
import { useCatalog } from "./context";

/** Selector rápido de talla (botón + de las tarjetas) */
export function QuickAdd({ p, onClose }: { p: Producto | null; onClose: () => void }) {
  const { A, CM, flyToCart, openProduct } = useCatalog();
  const miTalla = useCart((s) => s.miTalla);
  const img = useRef<HTMLImageElement>(null);
  const [picked, setPicked] = useState<string | null>(null);
  useEffect(() => setPicked(null), [p]);
  useEffect(() => { if (p) { ponerActividad(`📏 Eligiendo talla de ${p.nombre}`); return () => ponerActividad(null); } }, [p]);
  return (
    <Modal open={!!p} onClose={onClose} z={65}>
      {p && <>
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img ref={img} src={p.imagenes[0]} alt="" className="size-16 rounded-xl object-cover" />
          <div className="flex flex-1 flex-col gap-0.5">
            <strong className="text-sm uppercase">{p.nombre}</strong>
            <span className="font-bold">{money(p.precio)} {p.precioAntes && <s className="text-xs font-normal text-muted">{money(p.precioAntes)}</s>}</span>
          </div>
          <button onClick={onClose} aria-label="Cerrar" className="grid size-10 place-items-center rounded-full hover:bg-soft"><X size={20} /></button>
        </div>
        <p className="text-xs font-bold uppercase tracking-widest">Toca tu talla para agregarla</p>
        <div className="grid grid-cols-5 gap-2">
          {p.tallas.map((s, i) => {
            const ok = s.stock > 0, on = picked === s.talla;
            return (
              <motion.button key={s.talla} disabled={!ok || !!picked}
                initial={{ opacity: 0, y: 10 }} animate={{ opacity: ok ? 1 : 0.4, y: 0, scale: on ? [1, 1.15, 1] : 1 }} transition={{ delay: i * 0.02 }}
                whileTap={{ scale: 0.88 }}
                onClick={() => {
                  setPicked(s.talla);
                  setTimeout(() => { flyToCart(img.current, p.id, s.talla); onClose(); }, 220);
                }}
                className={`flex flex-col items-center rounded-xl border-[1.5px] py-2 pb-1.5 ${!ok ? "striped border-line" : on ? "border-ink bg-ink text-white" : s.talla === miTalla ? "border-ink bg-card" : "border-line bg-card"}`}>
                <b className={ok ? "" : "font-medium line-through"}>{s.talla}</b>
                <small className={`text-[10.5px] ${on ? "text-white/80" : "text-muted"}`}>{cmTxt(CM[s.talla])}</small>
                {ok && txtStockTalla(s.stock, A.mostrarStock) && <span className={`text-[10px] font-bold ${pocas(s.stock) ? "text-warn" : on ? "text-white/80" : "text-[#2a7a2a]"}`}>{txtStockTalla(s.stock, A.mostrarStock)}</span>}
              </motion.button>
            );
          })}
        </div>
        <button onClick={() => { onClose(); openProduct(p.id); }} className="h-12 rounded-xl border-[1.5px] border-ink font-semibold">Ver fotos y detalles</button>
      </>}
    </Modal>
  );
}

/** Panel que aparece cuando el tenis "aterriza" en la bolsa */
export function AddedDrawer({ item, onClose }: { item: { id: string; talla: string; k: number } | null; onClose: () => void }) {
  const { byId, productos, go, openQuick, CM, uni } = useCatalog();
  const lines = useBagLines();
  const [hover, setHover] = useState(false);
  const p = item ? byId[item.id] : null;
  const n = lines.reduce((a, l) => a + l.qty, 0);
  const total = lines.reduce((a, l) => a + l.precio * l.qty, 0);
  const sugg = useMemo(() => {
    if (!item) return [];
    const inBag = new Set(lines.map((l) => l.p.id));
    return productos.filter((x) => x.disponible && !inBag.has(x.id) && x.tallas.some((t) => t.talla === item.talla && t.stock > 0)).slice(0, 3);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item?.k]);
  useEffect(() => {
    if (!item || hover) return;
    const t = setTimeout(onClose, 6500);
    return () => clearTimeout(t);
  }, [item, hover, onClose]);
  const t = p?.tallas.find((x) => x.talla === item?.talla);

  return (
    <AnimatePresence>
      {item && p && (
        <motion.aside key={item.k} onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)} onTouchStart={() => setHover(true)}
          className="fixed inset-x-3 bottom-[calc(76px+env(safe-area-inset-bottom))] md:bottom-auto z-[80] mx-auto max-w-md overflow-hidden rounded-3xl bg-card shadow-[0_20px_60px_rgba(0,0,0,.3)] md:inset-x-auto md:right-6 md:top-20 md:bottom-auto md:w-[380px]"
          initial={{ y: 80, opacity: 0, scale: 0.9 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: 60, opacity: 0, scale: 0.95 }}
          transition={{ type: "spring", damping: 24, stiffness: 300 }}
          drag="y" dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.5 }} onDragEnd={(_, i) => i.offset.y > 60 && onClose()}>
          {!hover && <motion.div className="h-1 bg-wa" initial={{ width: "100%" }} animate={{ width: 0 }} transition={{ duration: 6.5, ease: "linear" }} />}
          <div className="p-4">
            <div className="mb-3 flex items-center gap-2">
              <motion.span className="grid size-7 place-items-center rounded-full bg-wa text-white" initial={{ scale: 0, rotate: -120 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 400, delay: 0.1 }}>
                <Check size={16} strokeWidth={3} />
              </motion.span>
              <strong className="flex-1">¡Agregado a tu pedido!</strong>
              <button onClick={onClose} aria-label="Cerrar" className="grid size-8 place-items-center rounded-full hover:bg-soft"><X size={18} /></button>
            </div>
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <motion.img src={p.imagenes[0]} alt="" className="size-16 rounded-xl object-cover" initial={{ scale: 0.5, rotate: 15 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", delay: 0.15 }} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold uppercase">{p.nombre}</p>
                <p className="text-[12.5px] text-muted">Talla <b className="text-ink">{item.talla}</b> · {cmTxt(CM[item.talla])}</p>
              </div>
              <b>{money(t?.precio ?? p.precio)}</b>
            </div>
            <div className="mt-3 flex items-center justify-between rounded-xl bg-bg px-3 py-2 text-sm">
              <span>{uni(n)} en tu pedido</span><Ticker value={total} className="font-extrabold" />
            </div>
            {sugg.length > 0 && (
              <div className="mt-3">
                <p className="mb-1.5 text-[11px] font-bold uppercase tracking-widest text-muted">También en talla {item.talla}</p>
                <div className="grid grid-cols-3 gap-2">
                  {sugg.map((s, i) => (
                    <motion.button key={s.id} onClick={() => openQuick(s.id)} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 + i * 0.06 }}
                      whileHover={{ y: -3 }} className="overflow-hidden rounded-xl border border-line text-left">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={s.imagenes[0]} alt="" className="aspect-square w-full object-cover" />
                      <span className="block truncate px-1.5 pt-1 text-[10.5px] font-semibold uppercase">{s.nombre}</span>
                      <span className="block px-1.5 pb-1.5 text-[11px] font-bold">{money(s.precio)}</span>
                    </motion.button>
                  ))}
                </div>
              </div>
            )}
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button onClick={onClose} className="h-11 rounded-xl border-[1.5px] border-ink text-sm font-semibold active:scale-95 transition">Seguir comprando</button>
              <button onClick={() => { onClose(); go("bag"); }} className="h-11 rounded-xl bg-ink text-sm font-semibold text-white active:scale-95 transition">Ver pedido →</button>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

/** Barra flotante con el resumen del pedido */
export function BagBar({ hidden }: { hidden: boolean }) {
  const { go, uni } = useCatalog();
  const lines = useBagLines();
  const bump = useCart((s) => s.bump);
  const n = lines.reduce((a, l) => a + l.qty, 0);
  const total = lines.reduce((a, l) => a + l.precio * l.qty, 0);
  return (
    <AnimatePresence>
      {n > 0 && !hidden && (
        <motion.button onClick={() => go("bag")}
          initial={{ y: 100, opacity: 0 }} animate={{ y: 0, opacity: 1, scale: bump ? [1, 1.05, 1] : 1 }} exit={{ y: 100, opacity: 0 }}
          transition={{ type: "spring", damping: 22, stiffness: 300 }} key="bar"
          className="fixed inset-x-3 bottom-[calc(70px+env(safe-area-inset-bottom))] md:bottom-6 z-[29] mx-auto flex max-w-[560px] items-center gap-2.5 rounded-2xl bg-ink py-2 pl-2 pr-3 text-white shadow-[0_10px_30px_rgba(0,0,0,.28)]">
          <span className="flex">
            <AnimatePresence initial={false}>
              {lines.slice(-3).map((l, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <motion.img key={l.p.id + l.talla} src={l.p.imagenes[0]} alt="" layout
                  initial={{ scale: 0, x: -10 }} animate={{ scale: 1, x: 0 }} exit={{ scale: 0 }}
                  className={`size-[38px] rounded-[10px] border-2 border-ink bg-neutral-700 object-cover ${i ? "-ml-3" : ""}`} />
              ))}
            </AnimatePresence>
          </span>
          <span className="flex flex-1 flex-col text-left leading-tight">
            <b className="text-[13.5px]">{uni(n)} en tu pedido</b>
            <Ticker value={total} className="text-[12.5px] opacity-80" />
          </span>
          <span className="whitespace-nowrap rounded-[10px] bg-white px-3 py-2 text-[13px] font-bold text-ink">Ver pedido →</span>
        </motion.button>
      )}
    </AnimatePresence>
  );
}

export function Toasts({ items }: { items: { k: number; msg: string }[] }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(140px+env(safe-area-inset-bottom))] md:bottom-28 z-[95] flex flex-col items-center gap-2">
      <AnimatePresence>
        {items.map((t) => (
          <motion.div key={t.k} layout initial={{ y: 30, opacity: 0, scale: 0.9 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: -10, opacity: 0, scale: 0.95 }}
            transition={{ type: "spring", damping: 22, stiffness: 400 }}
            className="rounded-xl bg-ink px-4 py-2.5 text-[13.5px] font-medium text-white shadow-lg">{t.msg}</motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
