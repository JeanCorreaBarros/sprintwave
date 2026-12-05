"use client";
import { AnimatePresence, motion } from "motion/react";
import { Bell, BellRing, Download, ExternalLink, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { activarNotificaciones, esIOSsinInstalar, pushPermiso, pushSoportado } from "@/lib/misPedidos";
import { money } from "@/lib/format";
import { WhatsAppIcon } from "../ui/WhatsAppIcon";

export type OrderState =
  | { fase: "creando" }
  | { fase: "listo"; clave: string; id: string; total: number; pares: number; img: string | null; waLink: string; url: string }
  | null;

/** Pantalla de pedido creado: comprobante + botón para enviarlo por WhatsApp */
export function OrderSuccess({ state, onSend, onClose }: { state: OrderState; onSend: () => void; onClose: () => void }) {
  return (
    <AnimatePresence>
      {state && (
        <motion.div className="fixed inset-0 z-[85] grid place-items-center bg-black/60 p-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div className="relative flex max-h-[94dvh] w-full max-w-md flex-col overflow-hidden rounded-3xl bg-card shadow-2xl"
            initial={{ scale: 0.85, y: 40 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, opacity: 0 }} transition={{ type: "spring", damping: 24, stiffness: 300 }}>
            {state.fase === "creando" ? (
              <div className="grid place-items-center gap-3 p-10 text-center">
                <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1.2, ease: "linear" }}><Loader2 size={40} /></motion.div>
                <p className="font-semibold">Preparando tu comprobante…</p>
                <p className="text-sm text-muted">Estamos armando tu pedido con fotos y precios.</p>
              </div>
            ) : (
              <>
                <div className="relative overflow-hidden bg-ink px-6 pb-5 pt-7 text-center text-white">
                  {Array.from({ length: 14 }).map((_, i) => (
                    <motion.span key={i} className="absolute top-1/2 left-1/2 size-2 rounded-full"
                      style={{ background: ["#1fa855", "#ffd84d", "#ff6b6b", "#fff"][i % 4] }}
                      initial={{ x: 0, y: 0, opacity: 1 }} animate={{ x: Math.cos(i * 0.45) * 170, y: Math.sin(i * 0.45) * 90 - 20, opacity: 0 }}
                      transition={{ duration: 1, delay: 0.25, ease: "easeOut" }} />
                  ))}
                  <motion.div className="mx-auto grid size-16 place-items-center rounded-full bg-wa" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 300, delay: 0.1 }}>
                    <motion.svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.35, duration: 0.4 }} />
                    </motion.svg>
                  </motion.div>
                  <h3 className="mt-3 font-display text-xl font-extrabold uppercase">¡Pedido listo!</h3>
                  <p className="text-sm text-white/70">Pedido <b className="text-white">#{state.id}</b> · {state.pares} par{state.pares > 1 ? "es" : ""} · {money(state.total)}</p>
                </div>
                <div className="flex-1 overflow-y-auto bg-soft p-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {state.img && <motion.img src={state.img} alt={`Comprobante del pedido ${state.id}`} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="mx-auto w-full rounded-xl shadow-lg" />}
                </div>
                <div className="grid gap-2 p-4">
                  <motion.button onClick={onSend} whileTap={{ scale: 0.97 }} animate={{ scale: [1, 1.03, 1] }} transition={{ repeat: Infinity, duration: 1.8, delay: 1 }}
                    className="flex h-14 items-center justify-center gap-2 rounded-xl bg-wa text-[15.5px] font-semibold text-white shadow-[0_8px_22px_rgba(31,168,85,.35)]">
                    <WhatsAppIcon /> Enviar pedido por WhatsApp
                  </motion.button>
                  <div className="grid grid-cols-2 gap-2">
                    {state.img && <a href={state.img} download={`pedido-${state.id}.jpg`} className="flex h-11 items-center justify-center gap-1.5 rounded-xl border-[1.5px] border-ink text-sm font-semibold"><Download size={16} />Descargar</a>}
                    <a href={state.url} target="_blank" rel="noopener" className="flex h-11 items-center justify-center gap-1.5 rounded-xl border-[1.5px] border-ink text-sm font-semibold"><ExternalLink size={16} />Ver comprobante</a>
                  </div>
                  <Avisame id={state.id} clave={state.clave} />
                  <button onClick={onClose} className="text-sm text-muted underline underline-offset-4">Volver al catálogo</button>
                </div>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Ofrece avisarle al cliente (notificación) cuando la tienda le responda */
function Avisame({ id, clave }: { id: string; clave: string }) {
  const [st, setSt] = useState<"ofrecer" | "activa" | "nada" | "ios">("nada");
  useEffect(() => {
    if (!clave) return;
    if (esIOSsinInstalar()) setSt("ios");
    else if (!pushSoportado() || pushPermiso() === "denied") setSt("nada");
    else setSt(pushPermiso() === "granted" ? "activa" : "ofrecer");
  }, [clave]);
  if (st === "activa") return <p className="flex items-center justify-center gap-1.5 text-xs font-semibold text-wa"><BellRing size={14} />Te avisaremos aquí cuando te respondan</p>;
  if (st === "ios") return <p className="text-center text-xs text-muted">Te responderemos aquí mismo: vuelve a la tienda para ver los mensajes.</p>;
  if (st !== "ofrecer") return null;
  return (
    <button onClick={async () => setSt((await activarNotificaciones(id, clave)) === "ok" ? "activa" : "nada")}
      className="flex h-11 items-center justify-center gap-1.5 rounded-xl bg-soft text-sm font-semibold"><Bell size={16} />Avísame cuando me respondan</button>
  );
}
