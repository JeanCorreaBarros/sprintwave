"use client";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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

/** "También te puede gustar" al final de la ficha del producto: con flechas y avance automático */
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

  const fila = useRef<HTMLDivElement>(null);
  const [bordes, setBordes] = useState({ ini: true, fin: false });
  const [pausa, setPausa] = useState(false);
  const [visible, setVisible] = useState(false);

  const medir = useCallback(() => {
    const el = fila.current; if (!el) return;
    setBordes({ ini: el.scrollLeft < 8, fin: el.scrollLeft + el.clientWidth >= el.scrollWidth - 8 });
  }, []);
  /** mueve una tarjeta; con `vuelta`, al llegar al final regresa al inicio */
  const mover = useCallback((dir: 1 | -1, vuelta = false) => {
    const el = fila.current; if (!el) return;
    const card = el.firstElementChild as HTMLElement | null;
    const paso = card ? card.offsetWidth + 12 : el.clientWidth * 0.8;
    const fin = el.scrollLeft + el.clientWidth >= el.scrollWidth - 8;
    if (vuelta && dir === 1 && fin) el.scrollTo({ left: 0, behavior: "smooth" });
    else el.scrollBy({ left: dir * paso, behavior: "smooth" });
  }, []);

  // al cambiar de producto: vuelve al inicio y se reanuda
  useEffect(() => { fila.current?.scrollTo({ left: 0 }); setPausa(false); medir(); }, [p.id, medir]);
  useEffect(() => { medir(); }, [items.length, medir]);
  // solo se mueve sola cuando se ve en pantalla
  useEffect(() => {
    const el = fila.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, [items.length]);
  // avanza cada 3,5 s; se pausa con el mouse encima, al tocarla o si el cliente prefiere menos movimiento
  useEffect(() => {
    if (pausa || !visible || items.length < 3) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => mover(1, true), 3500);
    return () => clearInterval(t);
  }, [pausa, visible, items.length, mover]);

  if (!items.length) return null;
  const flecha = "absolute top-[38%] z-10 hidden size-11 -translate-y-1/2 place-items-center rounded-full border border-line bg-card/95 shadow-lg backdrop-blur transition hover:scale-105 disabled:pointer-events-none disabled:opacity-0 md:grid";
  const chica = "grid size-9 place-items-center rounded-full border border-line bg-card transition disabled:opacity-35";
  return (
    <section id="relacionados" className="mx-auto mt-6 scroll-mt-4 w-full max-w-6xl px-4 md:px-6">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="font-display text-[21px] font-extrabold uppercase tracking-wide">También te puede gustar</h2>
        {/* en celular: flechas pequeñas junto al título (además de deslizar con el dedo) */}
        <div className="flex flex-none gap-2 md:hidden">
          <button aria-label="Ver anteriores" disabled={bordes.ini} onClick={() => { setPausa(true); mover(-1); }} className={chica}><ChevronLeft size={18} /></button>
          <button aria-label="Ver siguientes" disabled={bordes.fin} onClick={() => { setPausa(true); mover(1); }} className={chica}><ChevronRight size={18} /></button>
        </div>
      </div>
      <div className="relative" onMouseEnter={() => setPausa(true)} onMouseLeave={() => setPausa(false)}
        onTouchStart={() => setPausa(true)} onFocusCapture={() => setPausa(true)}>
        <button aria-label="Ver anteriores" disabled={bordes.ini} onClick={() => mover(-1)} className={`${flecha} -left-5`}><ChevronLeft size={22} /></button>
        <div ref={fila} onScroll={medir}
          className="no-scrollbar -mx-4 grid snap-x snap-proximity auto-cols-[46%] grid-flow-col gap-3 overflow-x-auto overscroll-x-contain scroll-px-4 px-4 pb-2 md:mx-0 md:auto-cols-[23%] md:px-0">
          {items.map((x, i) => <div key={x.id} className="snap-start"><ProductCard p={x} i={i} /></div>)}
        </div>
        <button aria-label="Ver siguientes" disabled={bordes.fin} onClick={() => mover(1)} className={`${flecha} -right-5`}><ChevronRight size={22} /></button>
      </div>
    </section>
  );
}
