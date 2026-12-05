"use client";
import { motion } from "motion/react";
import { Plus } from "lucide-react";
import type { Producto } from "@/lib/types";
import { money, pct } from "@/lib/format";
import { useCart } from "@/lib/cart";
import { useCatalog } from "./context";

export function ProductCard({ p, i = 0 }: { p: Producto; i?: number }) {
  const { openProduct, openQuick, catalogo } = useCatalog();
  const moda = catalogo.tipo !== "tenis";
  const miTalla = useCart((s) => s.miTalla);
  const off = pct(p);
  return (
    <motion.article
      layout="position"
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "40px" }}
      transition={{ duration: 0.45, delay: (i % 4) * 0.05, ease: [0.2, 0.7, 0.3, 1] }}
      whileHover={{ y: -4 }}
      onClick={() => openProduct(p.id)}
      className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-line bg-card transition-shadow hover:shadow-xl"
    >
      <div className="relative aspect-[3/4] overflow-hidden bg-soft">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img data-fly-src src={p.imagenes[0]} alt={p.nombre} loading="lazy"
          className="size-full object-cover transition-transform duration-500 group-hover:scale-105" />
        {!p.disponible ? (
          <span className="absolute left-2 top-2 rounded-md bg-neutral-600 px-2 py-1 text-[11px] font-bold text-white">Agotado</span>
        ) : off ? (
          <motion.span initial={{ scale: 0, rotate: -12 }} whileInView={{ scale: 1, rotate: 0 }} viewport={{ once: true }}
            transition={{ type: "spring", delay: 0.2 }}
            className="absolute left-2 top-2 rounded-md bg-sale px-2 py-1 text-[11px] font-bold text-white">-{off}% OFF</motion.span>
        ) : null}
        {p.disponible && (
          <motion.button aria-label={`Agregar ${p.nombre}`} whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.85 }}
            onClick={(e) => { e.stopPropagation(); openQuick(p.id); }}
            className="absolute bottom-2 right-2 grid size-10 place-items-center rounded-full bg-ink text-white shadow-lg">
            <Plus size={22} />
          </motion.button>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-2.5 pb-3">
        {moda ? <>
          {p.categoria && <span className="text-[10px] font-semibold uppercase tracking-[.18em] text-muted">{p.categoria}</span>}
          <span className="text-[14px] font-semibold leading-tight">{p.nombre}</span>
          {p.marca && <span className="w-fit rounded-full border border-line px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wider">{p.marca}</span>}
        </> : <>
          <span className="text-[10.5px] font-semibold uppercase tracking-widest text-muted">{p.marca}</span>
          <span className="text-[13.5px] font-semibold uppercase leading-tight tracking-wide">{p.nombre}</span>
        </>}
        <span className={`text-[14.5px] font-bold ${p.precioAntes ? "text-sale" : ""}`}>
          {money(p.precio)}
          {p.precioAntes && <s className="ml-1.5 text-xs font-medium text-muted">{money(p.precioAntes)}</s>}
        </span>
        <div className="mt-auto flex flex-wrap gap-[3px] pt-1">
          {p.tallas.map((t) => (
            <span key={t.talla}
              className={`min-w-[22px] rounded px-1 py-0.5 text-center text-[10.5px] ${t.stock <= 0 ? "text-[#c2bdb3] line-through" : t.talla === miTalla ? "bg-ink font-semibold text-white" : "bg-soft font-semibold"}`}>
              {t.talla}
            </span>
          ))}
        </div>
      </div>
    </motion.article>
  );
}
