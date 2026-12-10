"use client";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion } from "motion/react";
import { ChevronDown, Gift, Loader2, ShoppingBag } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Modal } from "../ui/Modal";
import { useCatalog } from "./context";
import { anguloFinal, RuedaRuleta } from "./RuedaRuleta";
import { faltaTxt, useRuleta } from "@/lib/ruletaCliente";
import { money } from "@/lib/format";
import type { PremioGanado } from "@/lib/ruleta";

/** "10% OFF", "Domicilio gratis"… con el detalle de lo que vale */
export const detallePremio = (p: Pick<PremioGanado, "tipo" | "valor">) =>
  p.tipo === "envio" ? "Domicilio gratis en tu pedido" : p.tipo === "pct" ? `${p.valor}% de descuento en el par que tú elijas` : `${money(p.valor)} de descuento en el par que tú elijas`;
const venceTxt = (iso: string) => new Date(iso).toLocaleDateString("es-CO", { day: "numeric", month: "long" });

/** Confeti simple con motion */
function Confeti({ colores }: { colores: string[] }) {
  const piezas = Array.from({ length: 36 }, (_, i) => ({ i, x: (Math.random() - 0.5) * 340, y: -(120 + Math.random() * 220), r: Math.random() * 540, c: colores[i % colores.length] }));
  return (
    <div className="pointer-events-none absolute left-1/2 top-1/2 z-10">
      {piezas.map((p) => (
        <motion.span key={p.i} className="absolute block h-2.5 w-1.5 rounded-sm" style={{ background: p.c }}
          initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }} animate={{ x: p.x, y: [0, p.y, p.y + 380], opacity: [1, 1, 0], rotate: p.r }}
          transition={{ duration: 2.2, ease: "easeOut" }} />
      ))}
    </div>
  );
}

/** Lluvia de confeti a pantalla completa: dos cañones desde abajo y una lluvia desde arriba */
function ConfetiGrande({ colores }: { colores: string[] }) {
  const quieto = useReducedMotion();
  const piezas = useMemo(() => {
    const n = quieto ? 0 : 140;
    return Array.from({ length: n }, (_, i) => {
      const lado = i % 3; // 0 = cañón izquierdo, 1 = cañón derecho, 2 = lluvia
      const W = typeof window === "undefined" ? 400 : window.innerWidth, H = typeof window === "undefined" ? 800 : window.innerHeight;
      const x0 = lado === 0 ? 0 : lado === 1 ? W : Math.random() * W;
      const y0 = lado === 2 ? -30 : H;
      const x1 = lado === 0 ? W * (0.2 + Math.random() * 0.6) : lado === 1 ? W * (0.2 + Math.random() * 0.6) : x0 + (Math.random() - 0.5) * 160;
      const yPico = lado === 2 ? H * (0.3 + Math.random() * 0.4) : H * (0.05 + Math.random() * 0.45);
      return { i, x0, y0, x1, yPico, yFin: H + 40, r: (Math.random() - 0.5) * 1440, c: colores[i % colores.length], w: 6 + Math.random() * 8, h: 8 + Math.random() * 10,
        redondo: Math.random() < 0.3, d: 2.4 + Math.random() * 1.6, delay: lado === 2 ? 0.25 + Math.random() * 0.6 : Math.random() * 0.25 };
    });
  }, [colores, quieto]);
  return (
    <div className="pointer-events-none fixed inset-0 z-[82] overflow-hidden">
      {piezas.map((p) => (
        <motion.span key={p.i} className="absolute left-0 top-0 block" style={{ background: p.c, width: p.w, height: p.redondo ? p.w : p.h, borderRadius: p.redondo ? 99 : 2 }}
          initial={{ x: p.x0, y: p.y0, rotate: 0, opacity: 1 }}
          animate={{ x: [p.x0, p.x1, p.x1 + (Math.random() - 0.5) * 80], y: [p.y0, p.yPico, p.yFin], rotate: p.r, opacity: [1, 1, 0.9] }}
          transition={{ duration: p.d, delay: p.delay, ease: ["easeOut", "easeIn"], times: [0, 0.35, 1] }} />
      ))}
    </div>
  );
}

/** Celebración al ganar: pantalla completa con rayos girando, el premio que "salta" y confeti */
function Celebracion({ premio, colores, onListo }: { premio: PremioGanado; colores: string[]; onListo: () => void }) {
  useEffect(() => {
    try { navigator.vibrate?.([80, 60, 80, 60, 220]); } catch {}
  }, []);
  const grande = premio.tipo === "envio" ? "🚚 GRATIS" : premio.tipo === "pct" ? `${premio.valor}% OFF` : `-${money(premio.valor)}`;
  if (typeof document === "undefined") return null;
  return createPortal(
    <>
      <motion.div className="fixed inset-0 z-[80] grid place-items-center bg-black/75 p-6 backdrop-blur-sm" onClick={onListo}
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
        {/* rayos de luz girando detrás del premio */}
        <motion.div className="pointer-events-none absolute size-[150vmax] opacity-40"
          style={{ background: `repeating-conic-gradient(from 0deg, ${colores[0] || "#f59e0b"} 0deg 10deg, transparent 10deg 24deg)`, maskImage: "radial-gradient(circle, black 0%, transparent 55%)", WebkitMaskImage: "radial-gradient(circle, black 0%, transparent 55%)" }}
          animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 18, ease: "linear" }} />
        <motion.div className="relative grid w-full max-w-[340px] justify-items-center gap-3 text-center text-white" onClick={(e) => e.stopPropagation()}
          initial={{ scale: 0.2, rotate: -12, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 14, delay: 0.1 }}>
          <motion.p className="font-display text-[34px] font-black uppercase tracking-tight drop-shadow-[0_4px_18px_rgba(0,0,0,.5)]"
            animate={{ scale: [1, 1.08, 1] }} transition={{ repeat: Infinity, duration: 1.1, delay: 0.8 }}>🎉 ¡Ganaste! 🎉</motion.p>
          <motion.div className="relative w-full overflow-hidden rounded-3xl bg-gradient-to-br from-amber-300 via-amber-400 to-orange-500 px-5 py-7 text-ink shadow-[0_0_60px_rgba(251,191,36,.65)]"
            animate={{ boxShadow: ["0 0 40px rgba(251,191,36,.5)", "0 0 90px rgba(251,191,36,.95)", "0 0 40px rgba(251,191,36,.5)"] }} transition={{ repeat: Infinity, duration: 1.6 }}>
            {/* brillo que cruza la tarjeta */}
            <motion.span className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 skew-x-[-20deg] bg-white/50 blur-md"
              animate={{ left: ["-50%", "150%"] }} transition={{ repeat: Infinity, duration: 2.2, repeatDelay: 0.8, ease: "easeInOut" }} />
            <p className="text-[12px] font-bold uppercase tracking-[.25em] opacity-70">Tu premio</p>
            <motion.p className="mt-1 font-display text-[46px] font-black leading-none" initial={{ scale: 0 }} animate={{ scale: [0, 1.3, 1] }} transition={{ delay: 0.45, duration: 0.6 }}>{grande}</motion.p>
            <p className="mt-2 text-[15px] font-bold">{premio.texto}</p>
            <p className="mt-1 text-[12.5px] font-medium opacity-80">{detallePremio(premio)}</p>
          </motion.div>
          <motion.button onClick={onListo} whileTap={{ scale: 0.95 }} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1 }}
            className="mt-1 h-[52px] w-full rounded-2xl bg-white text-[16px] font-extrabold uppercase text-ink shadow-lg">¡Lo quiero! 🎁</motion.button>
        </motion.div>
      </motion.div>
      <ConfetiGrande colores={[...colores, "#fde047", "#ffffff"]} />
    </>,
    document.body,
  );
}

/** Términos y condiciones del juego, armados con la configuración real de la ruleta */
function Terminos({ R }: { R: NonNullable<ReturnType<typeof useCatalog>["A"]["ruletaPublica"]> }) {
  const [abierto, setAbierto] = useState(false);
  const espera = R.soloUnaVez ? "Puedes participar una sola vez." : R.esperaHoras ? `Puedes girar una vez cada ${R.esperaHoras >= 48 && R.esperaHoras % 24 === 0 ? `${R.esperaHoras / 24} días` : `${R.esperaHoras} horas`}.` : "Puedes girar una vez por periodo.";
  const items = [
    `Juego promocional gratuito: no tienes que comprar nada para girar. ${espera}`,
    "Solo se permite un giro por persona, por dispositivo y por conexión a internet (IP). Si varias personas comparten la misma red, puede que solo una pueda participar.",
    "El resultado lo decide nuestro sistema al azar. No todas las casillas tienen la misma probabilidad de salir.",
    `El premio dura ${R.diasPremio || 1} día${(R.diasPremio || 1) > 1 ? "s" : ""} desde que lo ganas y queda guardado en este navegador o celular: si borras los datos del navegador o cambias de celular, se pierde.`,
    "Los descuentos (% o $) aplican a un solo par o producto, el que tú elijas en tu bolsa. El descuento en pesos nunca supera el precio de ese par.",
    "El domicilio gratis aplica al pedido donde uses el premio, dentro de nuestras zonas de entrega.",
    ...(R.compraMinima ? [`Para usar el premio, tu pedido debe ser de mínimo ${money(R.compraMinima)}.`] : []),
    "Cada premio se usa una sola vez, en un solo pedido. No es acumulable con otros premios de la ruleta, no se cambia por dinero y no es transferible.",
    "Si ganas un premio nuevo, reemplaza al que tenías sin usar.",
    "El pedido queda sujeto a disponibilidad de tallas y stock.",
    "Podemos modificar, pausar o terminar el juego en cualquier momento. Un premio obtenido por fallas técnicas o uso indebido (por ejemplo, intentar girar varias veces cambiando de red o de navegador) puede anularse.",
  ];
  return (
    <div className="w-full">
      <button onClick={() => setAbierto((v) => !v)} className="mx-auto flex items-center gap-1 text-[12.5px] font-semibold text-muted underline underline-offset-4" aria-expanded={abierto}>
        Términos y condiciones <ChevronDown size={14} className={`transition ${abierto ? "rotate-180" : ""}`} />
      </button>
      <AnimatePresence initial={false}>
        {abierto && (
          <motion.ol initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
            className="mt-2 grid list-decimal gap-1.5 overflow-hidden rounded-xl bg-soft py-3 pl-8 pr-3 text-left text-[12px] leading-relaxed text-muted">
            {items.map((t) => <li key={t}>{t}</li>)}
          </motion.ol>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Botón flotante + modal de la ruleta. Solo se muestra si está prendida en el panel. */
export function Ruleta({ oculto = false }: { oculto?: boolean }) {
  const { A, go, view } = useCatalog();
  const R = A.ruletaPublica;
  const { premio, proximo, abierta, listo, abrir, setPremio, setProximo, cargar } = useRuleta();
  const rot = useMotionValue(0);
  const [girando, setGirando] = useState(false);
  const [resultado, setResultado] = useState<{ texto: string; premio: PremioGanado | null } | null>(null);
  const [error, setError] = useState("");
  const [ahora, setAhora] = useState(0);
  const [fiesta, setFiesta] = useState<PremioGanado | null>(null);
  const activa = !!R?.activa && R.casillas.length >= 2;

  useEffect(() => { if (activa) cargar(); }, [activa, cargar]);
  useEffect(() => {
    if (!abierta) return;
    setAhora(Date.now());
    const t = setInterval(() => setAhora(Date.now()), 30e3);
    return () => clearInterval(t);
  }, [abierta]);
  if (!activa || !R) return null;

  // proximo: 0 = puede girar; -1 = ya participó y es una sola vez; otro = fecha en que puede volver
  const espera = proximo === -1 ? Infinity : proximo > ahora ? proximo - ahora : 0;
  const nunca = !Number.isFinite(espera);
  const puede = listo && !espera && !girando;
  const cerrar = () => { if (girando) return; abrir(false); setResultado(null); setError(""); };

  const girar = async () => {
    if (!puede) return;
    setGirando(true); setError(""); setResultado(null);
    // la rueda empieza a girar de una vez mientras el servidor sortea
    const arranque = animate(rot, rot.get() + 720, { duration: 1.2, ease: "easeIn" });
    try {
      const r = await fetch("/api/ruleta", { method: "POST" });
      const j = await r.json();
      if (!r.ok) {
        arranque.stop();
        if (j.proximo) setProximo(j.proximo);
        throw new Error(j.error || "No se pudo girar");
      }
      await arranque;
      await animate(rot, anguloFinal(rot.get(), j.indice, R.casillas.length, 6), { duration: 5.2, ease: [0.1, 0.7, 0.15, 1] });
      setProximo(j.proximo || 0);
      setAhora(Date.now());
      if (j.premio) { setPremio(j.premio); setFiesta(j.premio); }
      setResultado({ texto: j.texto, premio: j.premio });
    } catch (e) {
      setError((e as Error).message);
    } finally { setGirando(false); }
  };

  const tieneOtro = premio && resultado?.premio?.codigo !== premio.codigo;
  return (
    <>
      <AnimatePresence>
        {!oculto && !abierta && (
          <motion.button key="btn" onClick={() => abrir(true)} aria-label={premio ? "Ver mi premio de la ruleta" : "Girar la ruleta de premios"}
            initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0, opacity: 0 }} whileTap={{ scale: 0.9 }}
            className="fixed right-3 bottom-[calc(150px+env(safe-area-inset-bottom))] z-[31] grid size-[58px] place-items-center rounded-full bg-gradient-to-br from-amber-300 via-amber-400 to-orange-500 text-white shadow-[0_10px_26px_rgba(245,158,11,.5)] md:bottom-28 md:right-6">
            <motion.span animate={{ rotate: [0, -14, 12, -8, 0] }} transition={{ repeat: Infinity, duration: 1.4, repeatDelay: 3 }}><Gift size={27} strokeWidth={2.2} /></motion.span>
            <span className={`absolute -top-1 -right-1 rounded-full px-1.5 py-0.5 text-[10px] font-extrabold shadow ${premio ? "bg-wa text-white" : "bg-ink text-white"}`}>{premio ? "1" : "GIRA"}</span>
          </motion.button>
        )}
      </AnimatePresence>

      <AnimatePresence>{fiesta && <Celebracion key="fiesta" premio={fiesta} colores={R.casillas.map((c) => c.color)} onListo={() => setFiesta(null)} />}</AnimatePresence>
      <Modal open={abierta} onClose={cerrar} title={<span className="flex items-center gap-2"><Gift size={19} />{R.titulo}</span>} z={70}>
        <div className="relative grid justify-items-center gap-4 pb-1 pt-3">
          {resultado?.premio && !fiesta && <Confeti colores={R.casillas.map((c) => c.color)} />}
          <div className="w-full max-w-[330px]">
            <RuedaRuleta casillas={R.casillas} rotar={rot} tam={Math.min(330, typeof window === "undefined" ? 330 : window.innerWidth - 56)} />
          </div>

          <AnimatePresence mode="wait">
            {resultado ? (
              <motion.div key="res" initial={{ opacity: 0, y: 10, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} className="grid w-full justify-items-center gap-2 text-center">
                {resultado.premio ? (
                  <>
                    <p className="font-display text-[22px] font-extrabold uppercase">🎉 ¡Ganaste {resultado.premio.texto}!</p>
                    <p className="text-[14px] text-muted">{detallePremio(resultado.premio)} · vence el <b className="text-ink">{venceTxt(resultado.premio.vence)}</b>.
                      {resultado.premio.compraMinima ? ` Pedido mínimo de ${money(resultado.premio.compraMinima)}.` : ""}</p>
                    <ol className="w-full rounded-xl bg-soft p-3 text-left text-[13px] leading-relaxed">
                      <li><b>1.</b> Tu premio ya quedó guardado en tu bolsa 🎁</li>
                      {resultado.premio.tipo === "envio" ? (
                        <li><b>2.</b> Agrega los productos que quieras: el domicilio te sale gratis.</li>
                      ) : (<>
                        <li><b>2.</b> Agrega los tenis o productos que quieras.</li>
                        <li><b>3.</b> En tu bolsa eliges <b>a qué par</b> le aplicas el descuento (vale para uno solo).</li>
                      </>)}
                      <li><b>{resultado.premio.tipo === "envio" ? 3 : 4}.</b> Haz tu pedido: el descuento se aplica solo.</li>
                    </ol>
                    <button onClick={() => { cerrar(); if (view !== "bag") go("bag"); }} className="mt-1 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-ink font-semibold text-white"><ShoppingBag size={18} />Ir a mi pedido</button>
                    <button onClick={cerrar} className="text-sm text-muted underline underline-offset-4">Seguir comprando</button>
                  </>
                ) : (
                  <>
                    <p className="font-display text-[20px] font-extrabold uppercase">😅 {resultado.texto}</p>
                    <p className="text-[14px] text-muted">Esta vez no hubo premio. {nunca ? "¡Gracias por participar!" : `Vuelve a intentarlo en ${faltaTxt(espera)}.`}</p>
                    <button onClick={cerrar} className="mt-1 h-12 w-full rounded-xl bg-ink font-semibold text-white">Seguir comprando</button>
                  </>
                )}
              </motion.div>
            ) : (
              <motion.div key="girar" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid w-full justify-items-center gap-2 text-center">
                {premio && (
                  <div className="w-full rounded-xl bg-[#e6f4e6] px-3 py-2.5 text-[13.5px] text-[#1f7a35]">
                    🎁 Tienes <b>{premio.texto}</b> guardado: {detallePremio(premio).toLowerCase()} · vence el {venceTxt(premio.vence)}.
                  </div>
                )}
                {espera ? (
                  nunca ? <p className="text-[14px] text-muted">Ya participaste en la ruleta. ¡Gracias por jugar! 🙌</p>
                  : <p className="text-[14px] text-muted">Ya participaste. Podrás volver a girar en <b className="text-ink">{faltaTxt(espera)}</b>.</p>
                ) : (
                  <p className="text-[14px] text-muted">{tieneOtro ? "Si ganas otro premio, reemplaza el que tienes." : "Gira una vez y gana descuentos o domicilio gratis en tu pedido."}</p>
                )}
                {error && <p className="text-[13px] font-semibold text-sale">{error}</p>}
                <motion.button onClick={girar} disabled={!puede} whileTap={{ scale: 0.96 }}
                  animate={puede ? { scale: [1, 1.04, 1] } : undefined} transition={puede ? { repeat: Infinity, duration: 1.3 } : undefined}
                  className="mt-1 flex h-[54px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-[16px] font-extrabold uppercase tracking-wide text-white shadow-[0_8px_22px_rgba(245,158,11,.4)] disabled:from-neutral-300 disabled:to-neutral-400 disabled:shadow-none">
                  {girando ? <><Loader2 size={19} className="animate-spin" />Girando…</> : !listo ? <Loader2 size={19} className="animate-spin" /> : espera ? (nunca ? "Ya participaste" : "Vuelve pronto") : "¡Girar!"}
                </motion.button>
                {premio && view !== "bag" && !girando && (
                  <button onClick={() => { cerrar(); go("bag"); }} className="text-sm text-muted underline underline-offset-4">Ir a mi pedido</button>
                )}
              </motion.div>
            )}
          </AnimatePresence>
          {!girando && <Terminos R={R} />}
        </div>
      </Modal>
    </>
  );
}
