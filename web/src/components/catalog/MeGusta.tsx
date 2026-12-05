"use client";
import { AnimatePresence, motion } from "motion/react";
import { Heart } from "lucide-react";
import { useEffect, useState } from "react";

const KEY = "me-gusta";
const leer = (): string[] => { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; } };

/** "Me gusta": se guarda en el teléfono del cliente (sus favoritos) */
export function useMeGusta(id: string) {
  const [on, setOn] = useState(false);
  useEffect(() => { setOn(leer().includes(id)); }, [id]);
  const toggle = () => {
    const l = leer().filter((x) => x !== id);
    const nuevo = !on;
    if (nuevo) l.push(id);
    try { localStorage.setItem(KEY, JSON.stringify(l.slice(-200))); } catch {}
    setOn(nuevo);
    return nuevo;
  };
  return [on, toggle] as const;
}

export function BotonMeGusta({ id, onCambio, className = "" }: { id: string; onCambio?: (on: boolean) => void; className?: string }) {
  const [on, toggle] = useMeGusta(id);
  return (
    <motion.button whileTap={{ scale: 0.94 }} onClick={() => onCambio?.(toggle())} aria-pressed={on}
      className={`relative flex h-[50px] items-center justify-center gap-2 rounded-xl border-[1.5px] font-semibold transition-colors ${on ? "border-rose-500 bg-rose-50 text-rose-600" : "border-ink"} ${className}`}>
      <span className="relative grid place-items-center">
        <motion.span key={String(on)} initial={{ scale: on ? 0.3 : 1 }} animate={{ scale: [on ? 0.3 : 1, on ? 1.35 : 1, 1] }} transition={{ duration: 0.45 }}>
          <Heart size={19} fill={on ? "currentColor" : "none"} />
        </motion.span>
        <AnimatePresence>
          {on && [0, 1, 2, 3, 4, 5].map((i) => (
            <motion.span key={i} className="pointer-events-none absolute size-1.5 rounded-full bg-rose-500"
              initial={{ x: 0, y: 0, opacity: 1 }} exit={{ opacity: 0 }}
              animate={{ x: Math.cos((i / 6) * Math.PI * 2) * 18, y: Math.sin((i / 6) * Math.PI * 2) * 18, opacity: 0, scale: 0.4 }}
              transition={{ duration: 0.5 }} />
          ))}
        </AnimatePresence>
      </span>
      {on ? "Te gusta" : "Me gusta"}
    </motion.button>
  );
}
