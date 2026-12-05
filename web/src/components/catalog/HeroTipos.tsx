"use client";
import { motion } from "motion/react";
import { money, pct } from "@/lib/format";
import { esClaro, textoSlide, type Slide } from "@/lib/portada";
import type { Producto } from "@/lib/types";

/** Datos que necesitan las diapositivas automáticas (productos con TU precio de venta) */
export type DatosHero = { productos: Producto[]; onProducto: (id: string) => void };

export const enPromo = (productos: Producto[]) =>
  productos.filter((p) => p.disponible && p.precioAntes && p.imagenes.length).sort((a, b) => pct(b) - pct(a));

const capa = (fondo: string) => `radial-gradient(120% 90% at 85% 15%, ${fondo}00 0%, rgba(0,0,0,.35) 100%), ${fondo}`;

function Titulo({ t, claro, grande, chico }: { t: string; claro: boolean; grande?: boolean; chico?: boolean }) {
  const lines = t.split("\n").filter(Boolean);
  if (!lines.length) return null;
  return (
    <h2 className={`font-display font-black leading-[0.92] ${grande ? "text-[40px] @md:text-[46px] @3xl:text-8xl" : chico ? "line-clamp-2 text-[26px] @md:text-[32px] @3xl:line-clamp-3 @3xl:text-6xl" : "text-[36px] @md:text-[38px] @3xl:text-7xl"} break-words ${claro ? "text-neutral-900" : "text-white"}`}>
      {lines.map((l, i) => (
        <motion.span key={i} className="block" initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.15 + i * 0.1, duration: 0.6, ease: [0.2, 0.7, 0.3, 1] }}>{l}</motion.span>
      ))}
    </h2>
  );
}
function Boton({ txt, claro, onClick }: { txt: string; claro: boolean; onClick: () => void }) {
  if (!txt) return null;
  return (
    <motion.button initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.45 }} whileTap={{ scale: 0.97 }}
      onClick={onClick} className={`mt-4 h-[48px] rounded-xl px-7 font-semibold shadow-lg ${claro ? "bg-neutral-900 text-white" : "bg-white text-neutral-900"}`}>{txt}</motion.button>
  );
}
/** Círculos decorativos que se mueven despacio */
function Burbujas({ claro }: { claro: boolean }) {
  const c = claro ? "bg-black/5" : "bg-white/10";
  return (
    <>
      <motion.span className={`absolute -right-16 -top-16 size-64 rounded-full ${c}`} animate={{ scale: [1, 1.08, 1] }} transition={{ repeat: Infinity, duration: 6 }} />
      <motion.span className={`absolute -bottom-24 -left-10 size-72 rounded-full ${c}`} animate={{ scale: [1, 1.1, 1] }} transition={{ repeat: Infinity, duration: 8, delay: 1 }} />
    </>
  );
}

/** 🔥 Promos automáticas: los productos con más descuento, siempre al día */
export function SlidePromos({ s, d, onAccion }: { s: Slide; d: DatosHero; onAccion: () => void }) {
  const lista = enPromo(d.productos);
  const fondo = s.fondo || "#d7263d";
  const claro = esClaro(fondo);
  const max = lista.length ? pct(lista[0]) : 0;
  const t = textoSlide(s.titulo || "HASTA\n-{descuento}% OFF", { descuento: max, promos: lista.length });
  const top = lista.slice(0, 3);
  return (
    <div className="relative size-full overflow-hidden" style={{ background: capa(fondo) }}>
      <Burbujas claro={claro} />
      <div className="relative flex h-full flex-col justify-between gap-4 p-6 @3xl:flex-row @3xl:items-center @3xl:p-10">
        <div className="@3xl:max-w-[45%]">
          <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", delay: 0.1 }}
            className={`mb-3 inline-block rounded-full px-3 py-1 text-[12px] font-extrabold uppercase tracking-widest ${claro ? "bg-neutral-900 text-white" : "bg-white text-neutral-900"}`}>
            🔥 {lista.length} en promoción
          </motion.span>
          <Titulo t={t} claro={claro} />
          {s.texto && <p className={`mt-2 max-w-md text-[15px] ${claro ? "text-neutral-700" : "text-white/85"}`}>{textoSlide(s.texto, { descuento: max, promos: lista.length })}</p>}
          <Boton txt={s.boton} claro={claro} onClick={onAccion} />
        </div>
        <div className="grid grid-cols-3 gap-2 @3xl:w-[52%] @3xl:gap-3">
          {top.map((p, i) => (
            <motion.button key={p.id} onClick={() => d.onProducto(p.id)}
              initial={{ y: 40, opacity: 0, rotate: [-4, 3, -2][i] }} animate={{ y: [0, -6, 0], opacity: 1, rotate: [-4, 3, -2][i] }}
              transition={{ y: { repeat: Infinity, duration: 3 + i * 0.4, delay: 0.6 + i * 0.15 }, opacity: { delay: 0.3 + i * 0.12 } }}
              whileHover={{ scale: 1.04, rotate: 0 }}
              className="overflow-hidden rounded-2xl bg-white text-left text-neutral-900 shadow-xl">
              <div className="relative aspect-square">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.imagenes[0]} alt={p.nombre} className="size-full object-cover" draggable={false} />
                <span className="absolute left-1.5 top-1.5 rounded-md bg-red-600 px-1.5 py-0.5 text-[11px] font-black text-white">-{pct(p)}%</span>
              </div>
              <div className="p-2">
                <b className="block truncate text-[11.5px] uppercase @3xl:text-[13px]">{p.nombre}</b>
                <span className="text-[13px] font-extrabold text-red-600 @3xl:text-[15px]">{money(p.precio)}</span>
                <s className="ml-1 hidden text-[11px] text-neutral-400 @3xl:inline">{money(p.precioAntes!)}</s>
              </div>
            </motion.button>
          ))}
        </div>
      </div>
    </div>
  );
}

/** ⭐ Producto estrella: un producto con su precio, descuento y botón directo */
export function SlideProducto({ s, d }: { s: Slide; d: DatosHero }) {
  const p = d.productos.find((x) => x.id === s.valor && x.imagenes.length) || enPromo(d.productos)[0] || d.productos.find((x) => x.disponible && x.imagenes.length);
  if (!p) return null;
  const fondo = s.fondo || "#111111";
  const claro = esClaro(fondo);
  const off = p.precioAntes ? pct(p) : 0;
  return (
    <div className="relative size-full overflow-hidden" style={{ background: capa(fondo) }}>
      <Burbujas claro={claro} />
      <div className="relative grid h-full grid-rows-[minmax(0,1fr)_auto] @3xl:grid-cols-2 @3xl:grid-rows-1">
        <div className="relative min-h-0 @3xl:order-2">
          <motion.div className={`absolute left-[15%] top-[15%] size-[70%] rounded-full blur-2xl ${claro ? "bg-black/10" : "bg-white/20"}`} animate={{ scale: [1, 1.08, 1] }} transition={{ repeat: Infinity, duration: 4 }} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {/* la foto vive en su caja: nunca se monta sobre el nombre ni el precio */}
          <div className="absolute inset-x-6 bottom-7 top-6 flex items-center justify-center @3xl:inset-10">
          <motion.img src={p.imagenes[0]} alt={p.nombre} draggable={false} onClick={() => d.onProducto(p.id)}
            initial={{ scale: 0.7, rotate: -8, opacity: 0 }} animate={{ scale: 1, rotate: -4, opacity: 1, y: [0, -8, 0] }}
            transition={{ duration: 0.7, y: { repeat: Infinity, duration: 3.5, delay: 0.8 } }}
            className="relative max-h-full w-auto max-w-[85%] cursor-pointer rounded-3xl object-cover shadow-2xl" />
          </div>
          {off > 0 && (
            <motion.span initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 12 }} transition={{ type: "spring", delay: 0.6 }}
              className="absolute right-[8%] top-[8%] grid size-20 place-items-center rounded-full bg-red-600 text-center font-display text-[20px] font-black leading-none text-white shadow-xl @3xl:size-24 @3xl:text-2xl">-{off}%</motion.span>
          )}
        </div>
        <div className={`flex flex-col justify-center p-6 pt-0 @3xl:p-12 ${claro ? "text-neutral-900" : "text-white"}`}>
          <motion.span initial={{ opacity: 0 }} animate={{ opacity: 0.7 }} className="text-[12px] font-bold uppercase tracking-[.2em]">{s.texto || `${p.marca} · Producto estrella`}</motion.span>
          <Titulo t={s.titulo || p.nombre} claro={claro} chico={!s.titulo} />
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }} className="mt-2 flex items-baseline gap-2">
            <b className="font-display text-[30px] font-black @3xl:text-[38px]">{money(p.precio)}</b>
            {p.precioAntes && <s className="text-[16px] opacity-60">{money(p.precioAntes)}</s>}
          </motion.div>
          <div><Boton txt={s.boton || "¡Lo quiero!"} claro={claro} onClick={() => d.onProducto(p.id)} /></div>
        </div>
      </div>
    </div>
  );
}

/** 🐻 Personaje / imagen recortada (PNG) flotando sobre un color */
export function SlideFigura({ s, onAccion }: { s: Slide; onAccion: () => void }) {
  const fondo = s.fondo || "#111111";
  const claro = esClaro(fondo);
  const der = s.alinear !== "der"; // la figura va al lado contrario del texto
  return (
    <div className="relative size-full overflow-hidden" style={{ background: capa(fondo) }}>
      <Burbujas claro={claro} />
      <div className={`relative grid h-full grid-rows-[auto_1fr] @3xl:grid-rows-1 ${der ? "@3xl:grid-cols-[1.1fr_1fr]" : "@3xl:grid-cols-[1fr_1.1fr]"}`}>
        <div className={`flex flex-col justify-center p-6 pb-0 @3xl:p-12 ${der ? "" : "@3xl:order-2"} ${s.alinear === "centro" ? "items-center text-center" : ""}`}>
          <Titulo t={s.titulo} claro={claro} grande />
          {s.texto && <p className={`mt-2 max-w-md text-[15px] @3xl:text-lg ${claro ? "text-neutral-700" : "text-white/85"}`}>{s.texto}</p>}
          <div><Boton txt={s.boton} claro={claro} onClick={onAccion} /></div>
        </div>
        <div className="relative grid min-h-0 place-items-center p-4">
          <motion.div className={`absolute bottom-[8%] h-6 w-1/2 rounded-[50%] blur-md ${claro ? "bg-black/20" : "bg-black/40"}`}
            animate={{ scaleX: [1, 0.85, 1] }} transition={{ repeat: Infinity, duration: 3 }} />
          {s.imagen && (
            // eslint-disable-next-line @next/next/no-img-element
            <motion.img src={s.imagen} alt="" draggable={false}
              initial={{ y: 60, opacity: 0, scale: 0.8 }} animate={{ y: [0, -14, 0], opacity: 1, scale: 1, rotate: [-2, 2, -2] }}
              transition={{ opacity: { duration: 0.5 }, scale: { duration: 0.6 }, y: { repeat: Infinity, duration: 3, ease: "easeInOut" }, rotate: { repeat: Infinity, duration: 6, ease: "easeInOut" } }}
              className="relative max-h-full max-w-[90%] object-contain drop-shadow-2xl" />
          )}
        </div>
      </div>
    </div>
  );
}
