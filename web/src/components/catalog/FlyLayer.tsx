"use client";
import { AnimatePresence, motion } from "motion/react";
import { forwardRef, useImperativeHandle, useRef, useState } from "react";

type Flight = { key: number; src: string; from: DOMRect; to: DOMRect; onLand: () => void };
export type FlyHandle = { fly: (src: string, from: DOMRect, onLand: () => void) => void };

/** Busca el ícono de bolsa visible que esté más "arriba" (el de la hoja de producto si está abierta) */
function bagTarget(): DOMRect | null {
  const els = [...document.querySelectorAll<HTMLElement>("[data-bag-target]")].filter((e) => {
    const r = e.getBoundingClientRect();
    return r.width > 0 && r.bottom > 0 && r.top < innerHeight && getComputedStyle(e).visibility !== "hidden";
  });
  return els.at(-1)?.getBoundingClientRect() ?? null;
}

/** Capa de animación: la foto del tenis viaja en arco hasta la bolsa */
export const FlyLayer = forwardRef<FlyHandle>(function FlyLayer(_, ref) {
  const [flights, setFlights] = useState<Flight[]>([]);
  const [rings, setRings] = useState<{ key: number; x: number; y: number }[]>([]);
  const landed = useRef(new Set<number>());
  // onAnimationComplete también se dispara al terminar la animación de salida: solo cuenta la primera vez
  const land = (f: Flight, x: number, y: number) => {
    if (landed.current.has(f.key)) return;
    landed.current.add(f.key);
    f.onLand();
    setRings((r) => [...r, { key: f.key, x, y }]);
    setFlights((all) => all.filter((o) => o.key !== f.key));
  };

  useImperativeHandle(ref, () => ({
    fly(src, from, onLand) {
      const to = bagTarget();
      if (!to || matchMedia("(prefers-reduced-motion: reduce)").matches) { onLand(); return; }
      setFlights((f) => [...f, { key: Date.now() + Math.random(), src, from, to, onLand }]);
    },
  }));

  return (
    <div className="pointer-events-none fixed inset-0 z-[100]">
      <AnimatePresence>
        {flights.map((f) => {
          const size = Math.max(Math.min(f.from.width, f.from.height, 200), 76);
          const sx = f.from.left + f.from.width / 2 - size / 2;
          const sy = f.from.top + f.from.height / 2 - size / 2;
          const end = 26;
          const ex = f.to.left + f.to.width / 2 - end / 2;
          const ey = f.to.top + f.to.height / 2 - end / 2;
          // arco suave que nunca sale de la pantalla
          const peak = Math.max(Math.min(sy - 70, ey + (sy - ey) * 0.35), 12);
          const mx = sx + (ex - sx) * 0.4;
          return (
            <motion.img key={f.key} src={f.src} alt=""
              className="absolute left-0 top-0 object-cover shadow-2xl ring-4 ring-white"
              style={{ borderRadius: 999 }}
              initial={{ x: sx, y: sy, width: size, height: size, rotate: 0, opacity: 1, borderRadius: "28px" }}
              animate={{
                x: [sx, sx - 10, mx, ex],
                y: [sy, sy + 12, peak, ey],
                width: [size, size * 1.06, size * 0.45, end],
                height: [size, size * 1.06, size * 0.45, end],
                rotate: [0, -6, -18, 25],
                borderRadius: ["28px", "28px", "50%", "50%"],
                opacity: [1, 1, 1, 0.85],
              }}
              transition={{ duration: 1.05, times: [0, 0.12, 0.55, 1], ease: ["easeOut", "easeOut", [0.55, 0, 0.9, 0.5]] }}
              onAnimationComplete={() => land(f, ex + end / 2, ey + end / 2)}
              exit={{ opacity: 0, scale: 0.2, transition: { duration: 0.15 } }}
            />
          );
        })}
      </AnimatePresence>
      <AnimatePresence>
        {rings.map((r) => (
          <motion.span key={r.key} className="absolute rounded-full border-[3px] border-ink"
            style={{ left: r.x, top: r.y, x: "-50%", y: "-50%" }}
            initial={{ width: 10, height: 10, opacity: 0.9 }} animate={{ width: 70, height: 70, opacity: 0 }}
            transition={{ duration: 0.55, ease: "easeOut" }}
            onAnimationComplete={() => setRings((all) => all.filter((x) => x.key !== r.key))} />
        ))}
      </AnimatePresence>
    </div>
  );
});
