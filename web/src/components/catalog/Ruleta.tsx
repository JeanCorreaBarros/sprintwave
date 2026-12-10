"use client";
import { AnimatePresence, animate, motion, useMotionValue } from "motion/react";
import { Gift, Loader2, ShoppingBag } from "lucide-react";
import { useEffect, useState } from "react";
import { Modal } from "../ui/Modal";
import { useCatalog } from "./context";
import { anguloFinal, RuedaRuleta } from "./RuedaRuleta";
import { faltaTxt, useRuleta } from "@/lib/ruletaCliente";
import { money } from "@/lib/format";
import type { PremioGanado } from "@/lib/ruleta";

/** "10% OFF", "Domicilio gratis"… con el detalle de lo que vale */
export const detallePremio = (p: Pick<PremioGanado, "tipo" | "valor">) =>
  p.tipo === "envio" ? "Domicilio gratis en tu pedido" : p.tipo === "pct" ? `${p.valor}% de descuento en un par (el de menor precio de tu bolsa)` : `${money(p.valor)} de descuento en un par (el de menor precio de tu bolsa)`;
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
      if (j.premio) setPremio(j.premio);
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

      <Modal open={abierta} onClose={cerrar} title={<span className="flex items-center gap-2"><Gift size={19} />{R.titulo}</span>} z={70}>
        <div className="relative grid justify-items-center gap-4 pb-1 pt-3">
          {resultado?.premio && <Confeti colores={R.casillas.map((c) => c.color)} />}
          <div className="w-full max-w-[330px]">
            <RuedaRuleta casillas={R.casillas} rotar={rot} tam={Math.min(330, typeof window === "undefined" ? 330 : window.innerWidth - 56)} />
          </div>

          <AnimatePresence mode="wait">
            {resultado ? (
              <motion.div key="res" initial={{ opacity: 0, y: 10, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} className="grid w-full justify-items-center gap-2 text-center">
                {resultado.premio ? (
                  <>
                    <p className="font-display text-[22px] font-extrabold uppercase">🎉 ¡Ganaste {resultado.premio.texto}!</p>
                    <p className="text-[14px] text-muted">{detallePremio(resultado.premio)}. Se aplica solo cuando hagas tu pedido · vence el {venceTxt(resultado.premio.vence)}.
                      {resultado.premio.compraMinima ? ` Pedido mínimo de ${money(resultado.premio.compraMinima)}.` : ""}</p>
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
        </div>
      </Modal>
    </>
  );
}
