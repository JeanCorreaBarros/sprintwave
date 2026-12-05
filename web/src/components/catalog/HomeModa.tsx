"use client";
import { motion } from "motion/react";
import { ArrowRight, ShoppingBag } from "lucide-react";
import { useMemo } from "react";
import { pct } from "@/lib/format";
import type { EstiloCatalogo, Producto } from "@/lib/types";
import { useCatalog } from "./context";
import { RedesSociales } from "./RedesSociales";
import { PieTienda } from "./LinkPoliticas";
import { countBrands, Head, Rail } from "./views";

// Tres estilos de portada para los catálogos que no son tenis
const ESTILOS: Record<EstiloCatalogo, { hero: string; titulo: string; sub: string; boton: string; marco: string }> = {
  moda: { hero: "bg-[#efe9df] text-ink", titulo: "font-display italic", sub: "text-ink/60", boton: "bg-ink text-white", marco: "rounded-[28px]" },
  urbano: { hero: "bg-ink text-white", titulo: "font-display uppercase", sub: "text-white/60", boton: "bg-white text-ink", marco: "rounded-2xl" },
  minimal: { hero: "bg-card text-ink border border-line", titulo: "font-display uppercase tracking-tight", sub: "text-muted", boton: "border-[1.5px] border-ink text-ink", marco: "rounded-md" },
};

function Mosaico({ fotos, marco }: { fotos: string[]; marco: string }) {
  if (!fotos.length) return <div className={`grid aspect-[4/5] place-items-center bg-white/10 ${marco}`}><ShoppingBag size={60} className="opacity-30" /></div>;
  const [a, b, c] = fotos;
  return (
    <div className="grid h-full min-h-[300px] grid-cols-2 grid-rows-2 gap-2.5">
      {/* eslint-disable @next/next/no-img-element */}
      <motion.img src={a} alt="" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}
        className={`row-span-2 size-full object-cover shadow-xl ${marco} ${b ? "" : "col-span-2"}`} />
      {b && <motion.img src={b} alt="" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.7, delay: 0.15 }}
        className={`size-full object-cover shadow-lg ${marco} ${c ? "" : "row-span-2"}`} />}
      {c && <motion.img src={c} alt="" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.7, delay: 0.3 }}
        className={`size-full object-cover shadow-lg ${marco}`} />}
      {/* eslint-enable @next/next/no-img-element */}
    </div>
  );
}

export function HomeModa() {
  const { productos, catalogo, go, uni } = useCatalog();
  const e = ESTILOS[catalogo.estilo] || ESTILOS.moda;
  const avail = useMemo(() => productos.filter((p) => p.disponible), [productos]);
  const fotos = useMemo(() => avail.filter((p) => p.imagenes[0]).slice(0, 3).map((p) => p.imagenes[0]), [avail]);
  const porCategoria = useMemo(() => {
    const m = new Map<string, Producto[]>();
    for (const p of avail) if (p.categoria) m.set(p.categoria, [...(m.get(p.categoria) || []), p]);
    const orden = catalogo.categorias;
    return [...m.entries()].sort((a, b) => (orden.indexOf(a[0]) + 1 || 99) - (orden.indexOf(b[0]) + 1 || 99));
  }, [avail, catalogo.categorias]);
  const promo = useMemo(() => avail.filter((p) => p.precioAntes).sort((a, b) => pct(b) - pct(a)).slice(0, 12), [avail]);
  const marcas = countBrands(avail.filter((p) => p.marca));

  return (
    <div>
      <section className={`relative mt-4 grid gap-6 overflow-hidden p-6 md:grid-cols-[1.1fr_1fr] md:p-10 ${e.hero} ${e.marco}`}>
        <div className="flex flex-col justify-center">
          <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} className={`mb-3 text-xs font-bold uppercase tracking-[.3em] ${e.sub}`}>
            {catalogo.icono} Colección {catalogo.nombre}
          </motion.span>
          <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}
            className={`whitespace-pre-line text-[clamp(40px,9vw,88px)] font-extrabold leading-[.92] ${e.titulo}`}>
            {catalogo.titulo || catalogo.nombre}
          </motion.h1>
          {catalogo.eslogan && <p className={`mt-4 max-w-md text-[15px] ${e.sub}`}>{catalogo.eslogan}</p>}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <motion.button whileTap={{ scale: 0.96 }} onClick={() => go("shop")} className={`flex h-12 items-center gap-2 rounded-full px-6 text-[15px] font-semibold ${e.boton}`}>
              Ver todo <ArrowRight size={18} />
            </motion.button>
            <span className={`text-sm ${e.sub}`}>{uni(avail.length)} disponibles</span>
          </div>
        </div>
        <Mosaico fotos={fotos} marco={e.marco} />
      </section>

      {!avail.length && <p className="py-16 text-center text-muted">Muy pronto tendremos productos aquí. ¡Vuelve en unos días! ✨</p>}

      {porCategoria.length > 0 && <>
        <Head title="Compra por categoría" />
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {porCategoria.map(([c, l], i) => (
            <motion.button key={c} onClick={() => go("shop", { cat: c })} initial={{ opacity: 0 }} whileInView={{ opacity: 1 }}
              viewport={{ once: true }} transition={{ delay: i * 0.06 }} whileHover={{ y: -4 }}
              className={`group relative aspect-[4/5] overflow-hidden bg-soft text-left ${e.marco}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {l[0].imagenes[0] && <img src={l[0].imagenes[0]} alt={c} loading="lazy" className="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-110" />}
              <span className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
              <span className="absolute inset-x-3 bottom-3 text-white">
                <b className="block font-display text-xl font-extrabold uppercase leading-none">{c}</b>
                <small className="text-white/75">{uni(l.length)} →</small>
              </span>
            </motion.button>
          ))}
        </div>
      </>}

      {avail.length > 0 && <>
        <Head title="Lo nuevo" action="Ver todo →" onAction={() => go("shop")} />
        <Rail items={avail.slice(0, 12)} />
      </>}
      {promo.length > 0 && <>
        <Head title="🔥 En promoción" action="Ver todo →" onAction={() => go("shop", { promo: true })} />
        <Rail items={promo} />
      </>}
      {marcas.length > 0 && <>
        <Head title="Marcas" />
        <div className="flex flex-wrap gap-2">
          {marcas.map(([m, n]) => (
            <motion.button key={m} whileTap={{ scale: 0.95 }} onClick={() => go("shop", { brand: m })}
              className="rounded-full border border-line bg-card px-4 py-2.5 text-[13px] font-bold uppercase tracking-wider">
              {m} <small className="font-medium normal-case tracking-normal text-muted">· {n}</small>
            </motion.button>
          ))}
        </div>
      </>}
      <RedesSociales />
      <PieTienda />
    </div>
  );
}
