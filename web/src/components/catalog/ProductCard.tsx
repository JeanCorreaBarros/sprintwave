"use client";
import { motion } from "motion/react";
import { Plus } from "lucide-react";
import type { Producto } from "@/lib/types";
import { money, pct } from "@/lib/format";
import { useCart } from "@/lib/cart";
import { useCatalog } from "./context";

/** Solo lo ves tú (sesión de dueño): el precio de la tienda junto al tuyo */
export function PrecioTiendaAdmin({ tienda, tuyo, antes, grande = false }: { tienda: number; tuyo: number; antes?: number | null; grande?: boolean }) {
  const dif = tuyo - tienda;
  return (
    <span title="Solo tú lo ves (sesión de administrador)"
      className={`flex w-fit flex-wrap items-center gap-x-1 rounded-md border border-dashed border-amber-500 bg-amber-50 px-1.5 py-0.5 font-semibold text-amber-900 ${grande ? "text-[13px]" : "text-[10.5px]"}`}>
      🔒 Tienda {money(tienda)}{antes ? <s className="font-normal opacity-70">{money(antes)}</s> : null}
      {dif !== 0 && <b className={dif > 0 ? "text-emerald-700" : "text-red-600"}>{dif > 0 ? "+" : "−"}{money(Math.abs(dif))}</b>}
    </span>
  );
}

export function ProductCard({ p, i = 0 }: { p: Producto; i?: number }) {
  const { openProduct, openQuick, catalogo, preciosTienda } = useCatalog();
  const pt = preciosTienda?.[p.id];
  const moda = catalogo.tipo !== "tenis";
  const miTalla = useCart((s) => s.miTalla);
  const off = pct(p);
  return (
    // Sin animación de entrada ni "layout": en el celular hacían que los productos se movieran hacia arriba al hacer scroll.
    // El efecto de levantar la tarjeta queda solo en equipos con mouse (hover real).
    <article
      data-i={i}
      onClick={() => openProduct(p.id)}
      className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-line bg-card transition-[transform,box-shadow] duration-200 [@media(hover:hover)]:hover:-translate-y-1 [@media(hover:hover)]:hover:shadow-xl"
    >
      <div className="relative aspect-[3/4] overflow-hidden bg-soft">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img data-fly-src src={p.imagenes[0]} alt={p.nombre} loading="lazy"
          decoding="async" className="size-full object-cover transition-transform duration-500 [@media(hover:hover)]:group-hover:scale-105" />
        {!p.disponible ? (
          <span className="absolute left-2 top-2 rounded-md bg-neutral-600 px-2 py-1 text-[11px] font-bold text-white">Agotado</span>
        ) : off ? (
          <span className="absolute left-2 top-2 rounded-md bg-sale px-2 py-1 text-[11px] font-bold text-white">-{off}% OFF</span>
        ) : null}
        {p.uno1 && <span className={`absolute left-2 ${!p.disponible || off ? "top-9" : "top-2"} rounded-md bg-ink px-2 py-1 text-[11px] font-black tracking-wide text-white`}>1.1</span>}
        {p.disponible && (
          <motion.button aria-label={`Agregar ${p.nombre}`} whileTap={{ scale: 0.85 }}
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
        {pt && <PrecioTiendaAdmin tienda={pt.tienda} tuyo={p.precio} />}
        <div className="mt-auto flex flex-wrap gap-[3px] pt-1">
          {p.tallas.map((t) => (
            <span key={t.talla}
              className={`min-w-[22px] rounded px-1 py-0.5 text-center text-[10.5px] ${t.stock <= 0 ? "text-[#c2bdb3] line-through" : t.talla === miTalla ? "bg-ink font-semibold text-white" : "bg-soft font-semibold"}`}>
              {t.talla}
            </span>
          ))}
        </div>
      </div>
    </article>
  );
}
