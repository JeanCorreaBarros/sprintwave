"use client";
import { motion } from "motion/react";
import { useCatalog } from "./context";

/** Pestañas para pasar de un catálogo a otro (Tenis ↔ Ropa ↔ Gorras…). Solo aparece si hay más de uno activo. */
export function SelectorCatalogos() {
  const { catalogo, catalogos } = useCatalog();
  if (catalogos.length < 2) return null;
  return (
    <div className="sticky top-[61px] z-[19] border-b border-line bg-bg/90 backdrop-blur-md">
      <nav className="no-scrollbar mx-auto flex max-w-[1180px] justify-center gap-1 overflow-x-auto px-3 py-2">
        {catalogos.map((c) => {
          const on = c.id === catalogo.id;
          return (
            <a key={c.id} href={c.tipo === "tenis" ? "/" : `/c/${c.id}`} aria-current={on ? "page" : undefined}
              className={`relative flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-bold uppercase tracking-wider transition-colors ${on ? "text-white" : "text-muted hover:text-ink"}`}>
              {on && <motion.span layoutId="cat-activo" className="absolute inset-0 rounded-full bg-ink" transition={{ type: "spring", damping: 26, stiffness: 340 }} />}
              <span className="relative text-base leading-none">{c.icono}</span><span className="relative">{c.nombre}</span>
            </a>
          );
        })}
      </nav>
    </div>
  );
}
