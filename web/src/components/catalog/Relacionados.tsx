"use client";
import { useMemo } from "react";
import { inStock } from "@/lib/format";
import type { Producto } from "@/lib/types";
import { useCatalog } from "./context";
import { ProductCard } from "./ProductCard";

/** Puntaje de parecido: mismo modelo > misma marca/categoría > mismo público > precio parecido */
function parecido(a: Producto, b: Producto) {
  let s = 0;
  if (a.modelo && a.modelo === b.modelo) s += 5;
  if (a.marca && a.marca === b.marca) s += 3;
  if (a.categoria && a.categoria === b.categoria) s += 3;
  if (a.genero && b.genero && (a.genero === b.genero || b.genero === "unisex")) s += 1.5;
  const dif = Math.abs(a.precio - b.precio) / Math.max(a.precio, 1);
  s += dif <= 0.15 ? 2 : dif <= 0.35 ? 1 : 0;
  if (b.precioAntes) s += 0.5;
  return s;
}

/** "También te puede gustar" al final de la ficha del producto */
export function Relacionados({ p }: { p: Producto }) {
  const { productos } = useCatalog();
  const items = useMemo(() => {
    // pequeña variación estable por producto para no mostrar siempre los mismos
    const semilla = [...p.id].reduce((a, c) => a + c.charCodeAt(0), 0);
    return productos
      .filter((x) => x.id !== p.id && inStock(x) && x.imagenes.length)
      .map((x, i) => ({ x, s: parecido(p, x) + ((semilla * (i + 7)) % 10) / 40 }))
      .sort((a, b) => b.s - a.s)
      .slice(0, 10)
      .map((r) => r.x);
  }, [productos, p]);
  if (!items.length) return null;
  return (
    <section id="relacionados" className="mx-auto mt-6 scroll-mt-4 w-full max-w-6xl px-4 md:px-6">
      <h2 className="mb-3 font-display text-[21px] font-extrabold uppercase tracking-wide">También te puede gustar</h2>
      <div className="no-scrollbar -mx-4 grid snap-x snap-proximity auto-cols-[46%] grid-flow-col gap-3 overflow-x-auto overscroll-x-contain scroll-px-4 px-4 pb-2 md:mx-0 md:auto-cols-[23%] md:px-0">
        {items.map((x, i) => <div key={x.id} className="snap-start"><ProductCard p={x} i={i} /></div>)}
      </div>
    </section>
  );
}
