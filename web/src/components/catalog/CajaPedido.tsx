"use client";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { WhatsAppIcon } from "../ui/WhatsAppIcon";

/** Cuánto dura la animación completa (el pedido se crea mientras tanto) */
export const DURACION_CAJA = 3600;

const TEXTOS: [number, string, string][] = [
  [0, "Guardando tu pedido en la caja…", "Empacamos cada producto con cuidado 📦"],
  [1750, "Cerrando y sellando la caja…", "Tu comprobante va con fotos y precios"],
  [2600, "¡Enviándolo por WhatsApp!", "Ya casi está listo 🚀"],
];

/** Animación: los productos caen en una caja, se cierra, se sella y sale volando hacia WhatsApp */
export function CajaPedido({ fotos }: { fotos: string[] }) {
  const quieto = useReducedMotion();
  const [paso, setPaso] = useState(0);
  useEffect(() => {
    const ts = TEXTOS.slice(1).map(([t], i) => setTimeout(() => setPaso(i + 1), t));
    return () => ts.forEach(clearTimeout);
  }, []);
  const imgs = (fotos.length ? fotos : [""]).slice(0, 3);
  const caida = (i: number) => 0.35 + i * 0.38;

  return (
    <div className="grid place-items-center gap-4 px-6 pb-8 pt-6 text-center">
      <div className="relative h-[230px] w-[270px]">
        {/* WhatsApp que recibe la caja */}
        <motion.div className="absolute right-0 top-0 grid size-14 place-items-center rounded-full bg-wa text-white shadow-[0_8px_22px_rgba(31,168,85,.45)]"
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: [0, 0, 1, 1, 1.35, 1], opacity: [0, 0, 1, 1, 1, 1] }}
          transition={{ duration: 3.4, times: [0, 0.6, 0.72, 0.86, 0.93, 1], ease: "easeOut" }}>
          <WhatsAppIcon size={28} />
          <motion.span className="absolute inset-0 rounded-full border-2 border-wa" initial={{ scale: 1, opacity: 0 }}
            animate={{ scale: [1, 1.9], opacity: [0.8, 0] }} transition={{ delay: 3.15, duration: 0.7 }} />
        </motion.div>

        {/* Estela de la caja volando */}
        {!quieto && [0, 1, 2, 3].map((k) => (
          <motion.span key={k} className="absolute size-2 rounded-full bg-[#ffd84d]"
            style={{ left: 125 + k * 26, top: 120 - k * 26 }}
            initial={{ opacity: 0, scale: 0 }} animate={{ opacity: [0, 1, 0], scale: [0, 1.2, 0] }}
            transition={{ delay: 2.75 + k * 0.08, duration: 0.5 }} />
        ))}

        {/* La caja (todo lo que vuela junto) */}
        <motion.div className="absolute bottom-2 left-[45px] h-[150px] w-[160px]" style={{ originX: 0.5, originY: 1 }}
          animate={quieto ? undefined : { x: [0, 0, -6, 6, -4, 160], y: [0, 0, 0, 0, 0, -150], scale: [1, 1, 1, 1, 1, 0.22], rotate: [0, 0, -3, 3, 0, 18], opacity: [1, 1, 1, 1, 1, 0] }}
          transition={{ duration: 3.25, times: [0, 0.74, 0.78, 0.81, 0.84, 1], ease: "easeIn" }}>
          {/* fondo de la caja (adentro) */}
          <div className="absolute bottom-0 left-0 h-[100px] w-full rounded-b-md rounded-t-sm bg-[#8a5a2b]" />
          {/* solapas abiertas */}
          <motion.div className="absolute bottom-[96px] left-0 h-[34px] w-[80px] rounded-sm bg-[#b97d43]" style={{ originX: 0, originY: 1 }}
            initial={{ rotate: -55 }} animate={{ rotate: [-55, -55, 0], opacity: [1, 1, 0] }} transition={{ duration: 1.75, times: [0, 0.85, 1] }} />
          <motion.div className="absolute bottom-[96px] right-0 h-[34px] w-[80px] rounded-sm bg-[#b97d43]" style={{ originX: 1, originY: 1 }}
            initial={{ rotate: 55 }} animate={{ rotate: [55, 55, 0], opacity: [1, 1, 0] }} transition={{ duration: 1.75, times: [0, 0.85, 1] }} />

          {/* productos que caen adentro */}
          {imgs.map((src, i) => (
            <motion.div key={i} className="absolute bottom-[40px] size-[62px] overflow-hidden rounded-xl border-2 border-white bg-white shadow-lg"
              style={{ left: 10 + i * 42 }}
              initial={{ y: -190, rotate: (i - 1) * 14, opacity: 0 }}
              animate={{ y: [-190, 0, 4], opacity: [0, 1, 1], rotate: (i - 1) * 9 }}
              transition={{ delay: caida(i), duration: 0.55, ease: [0.3, 0.1, 0.4, 1.4] }}>
              {src
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={src} alt="" className="size-full object-cover" />
                : <span className="grid size-full place-items-center text-3xl">👟</span>}
            </motion.div>
          ))}

          {/* frente de la caja (tapa la parte de abajo de los productos) */}
          <div className="absolute bottom-0 left-0 h-[70px] w-full overflow-hidden rounded-b-md bg-[#c58b4f] shadow-[inset_0_6px_0_rgba(0,0,0,.08)]">
            <span className="absolute inset-x-0 top-0 h-2 bg-[#a8733d]" />
            <span className="absolute bottom-3 left-3 text-[9px] font-black uppercase tracking-[.2em] text-[#7a4f24]/70">Frágil ↑↑</span>
          </div>

          {/* al cerrar: la parte de arriba del frente tapa los productos (quedan adentro) */}
          <motion.div className="absolute bottom-[68px] left-0 h-[30px] w-full bg-[#c58b4f]" style={{ originY: 1 }}
            initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ delay: 1.95, duration: 0.2 }} />
          {/* tapa que baja */}
          <motion.div className="absolute bottom-[96px] left-[-6px] h-[26px] w-[172px] rounded-md bg-[#d39a5c] shadow-md"
            initial={{ y: -150, opacity: 0 }} animate={{ y: [-150, 0, -6, 0], opacity: [0, 1, 1, 1] }}
            transition={{ delay: 1.55, duration: 0.55, times: [0, 0.6, 0.8, 1] }}>
            <span className="absolute inset-x-0 bottom-0 h-1.5 rounded-b-md bg-[#b37a40]" />
          </motion.div>
          {/* cinta */}
          <motion.span className="absolute bottom-0 left-1/2 h-[122px] w-6 -translate-x-1/2 bg-[#e9d3a6]/90" style={{ originY: 0 }}
            initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ delay: 2.1, duration: 0.3 }} />
          {/* sello de WhatsApp */}
          <motion.span className="absolute bottom-[18px] left-1/2 grid size-11 -translate-x-1/2 place-items-center rounded-full bg-wa text-white shadow-lg ring-4 ring-white"
            initial={{ scale: 0, rotate: -30 }} animate={{ scale: [0, 1.5, 1], rotate: [-30, 10, 0] }} transition={{ delay: 2.35, duration: 0.4 }}>
            <WhatsAppIcon size={22} />
          </motion.span>
        </motion.div>

        {/* sombra */}
        <motion.span className="absolute bottom-0 left-[60px] h-3 w-[130px] rounded-[50%] bg-black/15 blur-sm"
          animate={{ opacity: [1, 1, 0], scaleX: [1, 1, 0.3] }} transition={{ duration: 3.0, times: [0, 0.85, 1] }} />
      </div>

      <div className="min-h-[52px]">
        <motion.p key={paso} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="font-display text-lg font-extrabold">{TEXTOS[paso][1]}</motion.p>
        <motion.p key={"s" + paso} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} className="text-sm text-muted">{TEXTOS[paso][2]}</motion.p>
      </div>
      <div className="flex gap-1.5">
        {TEXTOS.map((_, i) => <span key={i} className={`h-1.5 rounded-full transition-all duration-300 ${i <= paso ? "w-6 bg-wa" : "w-1.5 bg-line"}`} />)}
      </div>
    </div>
  );
}
