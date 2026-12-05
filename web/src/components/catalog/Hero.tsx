"use client";
import { AnimatePresence, motion, type Variants } from "motion/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";
import type { Portada, Slide } from "@/lib/portada";
import { SlideFigura, SlideProducto, SlidePromos, enPromo, type DatosHero } from "./HeroTipos";

type Props = {
  portada: Portada;
  /** Diapositiva que se usa si no hay ninguna configurada (título y eslogan del negocio) */
  base: Slide;
  /** Fotos automáticas (productos con stock) para diapositivas sin imagen */
  fotos: string[];
  onAccion: (s: Slide) => void;
  onTallas: () => void;
  /** En la vista previa del panel: fija la diapositiva y no avanza sola */
  fija?: number;
  /** productos (con tu precio) para las diapositivas de promos y producto estrella */
  datos?: DatosHero;
};

const ALTO: Record<Portada["altura"], string> = {
  normal: "h-[480px] @3xl:h-[540px]",
  alta: "h-[580px] @3xl:h-[660px]",
  pantalla: "h-[calc(100dvh-150px)] min-h-[480px] max-h-[900px]",
};

const efectos: Record<Portada["efecto"], Variants> = {
  deslizar: {
    in: (d: number) => ({ x: d >= 0 ? "100%" : "-100%", opacity: 1 }),
    on: { x: 0, opacity: 1, transition: { type: "spring", damping: 30, stiffness: 220 } },
    out: (d: number) => ({ x: d >= 0 ? "-35%" : "35%", opacity: 0.4, transition: { duration: 0.5 } }),
  },
  desvanecer: {
    in: { opacity: 0 }, on: { opacity: 1, transition: { duration: 0.8 } }, out: { opacity: 0, transition: { duration: 0.8 } },
  },
  zoom: {
    in: { opacity: 0, scale: 1.12 }, on: { opacity: 1, scale: 1, transition: { duration: 0.9, ease: [0.2, 0.7, 0.3, 1] } },
    out: { opacity: 0, scale: 0.94, transition: { duration: 0.6 } },
  },
};

function Botones({ s, claro, onAccion, onTallas }: { s: Slide; claro: boolean; onAccion: Props["onAccion"]; onTallas: Props["onTallas"] }) {
  if (!s.boton && !s.tallas) return null;
  return (
    <motion.div className={`mt-5 grid w-full max-w-sm gap-2.5 ${s.alinear === "centro" ? "mx-auto" : s.alinear === "der" ? "ml-auto" : ""}`}
      initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.45 }}>
      {s.boton && (
        <button onClick={() => onAccion(s)} className={`h-[50px] rounded-xl px-6 font-semibold transition active:scale-[.98] ${claro ? "bg-white text-ink" : "bg-ink text-white"}`}>{s.boton}</button>
      )}
      {s.tallas && <button onClick={onTallas} className="h-[50px] rounded-xl border-[1.5px] border-white px-6 font-semibold text-white transition active:scale-[.98]">¿Cuál es mi talla?</button>}
    </motion.div>
  );
}

function Textos({ s, grande }: { s: Slide; grande?: boolean }) {
  const lines = s.titulo.split("\n").filter(Boolean);
  return (
    <>
      {/* El título principal (h1) para Google lo pone la página; aquí va como subtítulo y solo si tiene texto */}
      {lines.length > 0 && <h2 className={`font-display font-black leading-[0.95] ${grande ? "text-[50px] @3xl:text-8xl" : "text-[44px] @3xl:text-7xl"}`}>
        {lines.map((l, i) => (
          <motion.span key={i} className="block" initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.15 + i * 0.1, duration: 0.6, ease: [0.2, 0.7, 0.3, 1] }}>{l}</motion.span>
        ))}
      </h2>}
      {s.texto && <motion.p className={`mt-2 max-w-md text-[15px] opacity-90 @3xl:text-lg ${s.alinear === "centro" ? "mx-auto" : s.alinear === "der" ? "ml-auto" : ""}`}
        initial={{ opacity: 0 }} animate={{ opacity: 0.9 }} transition={{ delay: 0.35 }}>{s.texto}</motion.p>}
    </>
  );
}

function Diapositiva({ s, foto, p, onAccion, onTallas, datos }: { s: Slide; foto: string; p: Portada; onAccion: Props["onAccion"]; onTallas: Props["onTallas"]; datos?: DatosHero }) {
  const tipo = s.tipo || "foto";
  if (tipo === "promos" && datos && enPromo(datos.productos).length) return <SlidePromos s={s} d={datos} onAccion={() => onAccion({ ...s, accion: s.accion === "tienda" ? "promo" : s.accion })} />;
  if (tipo === "producto" && datos?.productos.length) return <SlideProducto s={s} d={datos} />;
  if (tipo === "figura") return <SlideFigura s={s} onAccion={() => onAccion(s)} />;
  const txt = s.alinear === "centro" ? "text-center" : s.alinear === "der" ? "text-right" : "text-left";
  const capa = `rgba(0,0,0,${s.oscuro / 100})`;
  const Foto = ({ className = "" }: { className?: string }) =>
    foto ? (
      // eslint-disable-next-line @next/next/no-img-element
      <motion.img src={foto} alt="" draggable={false} className={`size-full object-cover ${className}`}
        initial={{ scale: 1.12 }} animate={{ scale: 1 }} transition={{ duration: 1.8, ease: [0.2, 0.7, 0.3, 1] }} />
    ) : <div className="size-full bg-[#d8d2c6]" />;

  if (p.diseno === "dividido") {
    return (
      <div className="grid size-full grid-rows-[1fr_auto] bg-ink text-white @3xl:grid-cols-2 @3xl:grid-rows-1">
        <div className="relative min-h-0 overflow-hidden @3xl:order-2"><Foto /></div>
        <div className={`flex flex-col justify-center p-6 @3xl:p-12 ${txt}`}>
          <Textos s={s} /><Botones s={s} claro onAccion={onAccion} onTallas={onTallas} />
        </div>
      </div>
    );
  }
  if (p.diseno === "compacto") {
    return (
      <div className="relative size-full overflow-hidden bg-ink text-white">
        <div className="absolute inset-y-0 right-0 w-[70%] @3xl:w-[60%]"><Foto /></div>
        <div className="absolute inset-0" style={{ background: `linear-gradient(90deg, var(--ink) 30%, transparent 75%), linear-gradient(0deg, ${capa}, ${capa})` }} />
        <div className={`relative flex h-full max-w-lg flex-col justify-center p-6 @3xl:p-10 ${txt}`}>
          <Textos s={s} /><Botones s={s} claro onAccion={onAccion} onTallas={onTallas} />
        </div>
      </div>
    );
  }
  const centrado = p.diseno === "centrado";
  return (
    <div className="relative size-full overflow-hidden text-white">
      <div className="absolute inset-0"><Foto /></div>
      <div className="absolute inset-0" style={{ background: centrado ? capa : `linear-gradient(180deg, transparent 25%, ${capa} 70%, rgba(0,0,0,${Math.min(0.95, s.oscuro / 100 + 0.25)}))` }} />
      <div className={`relative flex h-full w-full flex-col p-6 @3xl:p-10 ${centrado ? "items-center justify-center text-center" : `justify-end ${txt}`}`}>
        <div className={`w-full ${centrado ? "max-w-2xl" : "max-w-xl"} ${!centrado && s.alinear === "centro" ? "mx-auto" : !centrado && s.alinear === "der" ? "ml-auto" : ""}`}>
          <Textos s={s} grande={centrado} /><Botones s={centrado ? { ...s, alinear: "centro" } : s} claro={false} onAccion={onAccion} onTallas={onTallas} />
        </div>
      </div>
    </div>
  );
}

/** Portada del catálogo: una imagen o un carrusel animado (deslizar con el dedo, flechas, puntos con progreso) */
export function Hero({ portada: p, base, fotos, onAccion, onTallas, fija, datos }: Props) {
  const slides = p.slides.length ? p.slides : [base];
  const [[i, dir], setI] = useState<[number, number]>([0, 0]);
  const [pausa, setPausa] = useState(false);
  const n = slides.length;
  const idx = fija ?? Math.min(i, n - 1);
  const ir = (d: number) => setI(([x]) => [((x + d) % n + n) % n, d]);
  const auto = fija === undefined && n > 1 && p.autoplay > 0 && !pausa;

  useEffect(() => {
    if (!auto) return;
    const t = setTimeout(() => ir(1), p.autoplay * 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto, idx, p.autoplay, n]);

  const s = slides[idx];
  const foto = s.imagen || fotos[idx % Math.max(fotos.length, 1)] || "";
  const nuevo = (s.tipo || "foto") !== "foto";
  const alto = nuevo ? (p.altura === "normal" ? "h-[560px] @3xl:h-[480px]" : ALTO[p.altura]) : p.diseno === "compacto" ? "h-[340px] @3xl:h-[380px]" : p.diseno === "dividido" && p.altura === "normal" ? "h-[620px] @3xl:h-[540px]" : ALTO[p.altura];

  return (
    <div className="@container">
      <section className={`relative mt-3.5 overflow-hidden rounded-[22px] bg-ink ${alto}`}
        onMouseEnter={() => setPausa(true)} onMouseLeave={() => setPausa(false)}>
        <AnimatePresence initial={false} custom={dir}>
          <motion.div key={s.id + idx} className="absolute inset-0" custom={dir} variants={efectos[p.efecto]} initial="in" animate="on" exit="out"
            drag={n > 1 && fija === undefined ? "x" : false} dragConstraints={{ left: 0, right: 0 }} dragElastic={0.2}
            onDragEnd={(_, info) => { if (info.offset.x < -60) ir(1); else if (info.offset.x > 60) ir(-1); }}>
            <Diapositiva s={s} foto={foto} p={p} onAccion={onAccion} onTallas={onTallas} datos={datos} />
          </motion.div>
        </AnimatePresence>

        {n > 1 && (
          <>
            <button aria-label="Anterior" onClick={() => ir(-1)} className="absolute left-3 top-1/2 hidden size-11 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-neutral-900 shadow-lg backdrop-blur transition hover:scale-105 @3xl:grid"><ChevronLeft /></button>
            <button aria-label="Siguiente" onClick={() => ir(1)} className="absolute right-3 top-1/2 hidden size-11 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-neutral-900 shadow-lg backdrop-blur transition hover:scale-105 @3xl:grid"><ChevronRight /></button>
            <div className="absolute right-4 top-4 flex gap-1.5">
              {slides.map((x, k) => (
                <button key={x.id + k} aria-label={`Ir a la diapositiva ${k + 1}`} onClick={() => setI([k, k > idx ? 1 : -1])}
                  className={`relative h-1.5 overflow-hidden rounded-full bg-white/40 transition-all ${k === idx ? "w-8" : "w-3"}`}>
                  {k === idx && (
                    <motion.span key={`${idx}-${pausa}`} className="absolute inset-0 origin-left rounded-full bg-white"
                      initial={{ scaleX: auto ? 0 : 1 }} animate={{ scaleX: 1 }} transition={{ duration: auto ? p.autoplay : 0, ease: "linear" }} />
                  )}
                </button>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
