"use client";
import { ChevronLeft, ChevronRight, LayoutGrid, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Fila de botones que se desliza: flechas a los lados cuando hay más, la rueda del mouse la mueve de lado
 * y "Ver todas" la abre para ver todo de una vez. Al elegir algo se cierra y deja lo elegido a la vista.
 */
export function FilaDesliza({ children, total, seleccion, etiqueta = "Ver todas" }: {
  children: React.ReactNode; total?: number; seleccion?: string; etiqueta?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [bordes, setBordes] = useState({ izq: false, der: false });
  const [abierto, setAbierto] = useState(false);

  const medir = useCallback(() => {
    const el = ref.current; if (!el) return;
    const izq = el.scrollLeft > 4, der = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setBordes((b) => (b.izq === izq && b.der === der ? b : { izq, der }));
  }, []);

  useEffect(() => {
    const el = ref.current; if (!el) return;
    medir();
    const ro = new ResizeObserver(medir); ro.observe(el);
    // la rueda del mouse (arriba/abajo) mueve la fila de lado; al llegar al final, la página sigue normal
    const rueda = (e: WheelEvent) => {
      if (abierto || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      const puede = e.deltaY > 0 ? el.scrollLeft + el.clientWidth < el.scrollWidth - 1 : el.scrollLeft > 0;
      if (!puede) return;
      e.preventDefault();
      el.scrollLeft += e.deltaY;
    };
    el.addEventListener("wheel", rueda, { passive: false });
    return () => { ro.disconnect(); el.removeEventListener("wheel", rueda); };
  }, [medir, abierto]);

  // al elegir algo: se cierra la lista abierta y lo elegido queda centrado
  useEffect(() => {
    setAbierto(false);
    requestAnimationFrame(() => {
      const el = ref.current, chip = el?.querySelector<HTMLElement>("[data-on='true']");
      if (el && chip) el.scrollTo({ left: chip.offsetLeft - el.clientWidth / 2 + chip.offsetWidth / 2, behavior: "smooth" });
    });
  }, [seleccion]);

  const mover = (dir: number) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.75, behavior: "smooth" });
  const hayMas = bordes.izq || bordes.der;
  const flecha = "absolute top-1/2 z-[1] hidden md:grid size-8 -translate-y-[60%] place-items-center rounded-full bg-ink text-white shadow-md transition hover:scale-110";

  return (
    <div className="flex items-start gap-1.5">
      <div className="relative min-w-0 flex-1">
        <div ref={ref} onScroll={medir}
          className={`relative flex gap-1.5 pb-1 ${abierto ? "flex-wrap" : "no-scrollbar overflow-x-auto"}`}>
          {children}
        </div>
        {!abierto && bordes.izq && <>
          <span className="pointer-events-none absolute inset-y-0 left-0 w-14 bg-linear-to-r from-bg to-transparent" />
          <button type="button" aria-label="Ver anteriores" onClick={() => mover(-1)} className={`${flecha} left-0`}><ChevronLeft size={18} /></button>
        </>}
        {!abierto && bordes.der && <>
          <span className="pointer-events-none absolute inset-y-0 right-0 w-14 bg-linear-to-l from-bg to-transparent" />
          <button type="button" aria-label="Ver más" onClick={() => mover(1)} className={`${flecha} right-0`}><ChevronRight size={18} /></button>
        </>}
      </div>
      {(hayMas || abierto) && (
        <button type="button" onClick={() => setAbierto(!abierto)}
          aria-label={abierto ? "Ver menos" : etiqueta} aria-expanded={abierto}
          className="flex flex-none items-center gap-1.5 rounded-full border border-ink bg-card px-3 py-2 text-[12.5px] font-bold whitespace-nowrap transition hover:bg-ink hover:text-white">
          {abierto ? <X size={15} /> : <LayoutGrid size={15} />}
          <span className="hidden md:inline">{abierto ? "Ver menos" : `${etiqueta}${total ? ` (${total})` : ""}`}</span>
        </button>
      )}
    </div>
  );
}
