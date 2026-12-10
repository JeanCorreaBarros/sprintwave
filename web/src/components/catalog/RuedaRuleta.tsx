"use client";
import { motion, type MotionValue } from "motion/react";

/** Texto blanco u oscuro según qué tan claro es el color de la casilla */
const tinta = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  const l = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return l > 0.66 ? "#111" : "#fff";
};
const punto = (ang: number, r: number) => [Math.sin((ang * Math.PI) / 180) * r, -Math.cos((ang * Math.PI) / 180) * r];
/** parte el texto en dos renglones si es largo */
const renglones = (t: string) => {
  if (t.length <= 11 || !t.includes(" ")) return [t];
  const medio = t.length / 2;
  let mejor = -1;
  for (let i = 0; i < t.length; i++) if (t[i] === " " && (mejor < 0 || Math.abs(i - medio) < Math.abs(mejor - medio))) mejor = i;
  return [t.slice(0, mejor), t.slice(mejor + 1)];
};

/**
 * La ruleta dibujada (SVG). Solo recibe textos y colores. El giro lo controla quien la usa con `rotar` (grados).
 * La casilla i queda bajo la flecha de arriba cuando la rueda está en 360 − (i + 0,5)·(360 / n) grados.
 */
export function RuedaRuleta({ casillas, rotar, giro = 0, tam = 320, centro = "🎁" }:
  { casillas: { texto: string; color: string }[]; rotar?: MotionValue<number>; giro?: number; tam?: number; centro?: string }) {
  const n = Math.max(casillas.length, 1);
  const seg = 360 / n;
  return (
    <div className="relative mx-auto select-none" style={{ width: tam, height: tam }}>
      {/* aro con luces */}
      <div className="absolute inset-0 rounded-full bg-[conic-gradient(from_0deg,#fbbf24,#f59e0b,#fde68a,#f59e0b,#fbbf24)] p-[3.5%] shadow-[0_18px_45px_rgba(0,0,0,.35)]">
        <motion.div className="size-full rounded-full" style={rotar ? { rotate: rotar } : { rotate: giro }}>
          <svg viewBox="-100 -100 200 200" className="size-full overflow-visible">
            {casillas.map((c, i) => {
              const a0 = i * seg, a1 = (i + 1) * seg;
              const [x0, y0] = punto(a0, 100), [x1, y1] = punto(a1, 100);
              const d = n === 1 ? "M0,-100 A100,100 0 1,1 -0.01,-100 Z" : `M0,0 L${x0},${y0} A100,100 0 ${seg > 180 ? 1 : 0},1 ${x1},${y1} Z`;
              const ls = renglones(c.texto);
              const largo = Math.max(...ls.map((l) => l.length));
              // cabe entre el centro (radio ~27) y el borde (radio 90): ~0,64 de ancho por letra en negrita
              const fs = Math.min(13, 61 / (Math.max(largo, 4) * 0.64), seg * (ls.length > 1 ? 0.2 : 0.28));
              return (
                <g key={i}>
                  <path d={d} fill={c.color} stroke="rgba(255,255,255,.55)" strokeWidth={0.8} />
                  <g transform={`rotate(${a0 + seg / 2 - 90})`}>
                    <text x={90} y={0} textAnchor="end" dominantBaseline="middle" fill={tinta(c.color)} fontSize={fs} fontWeight={800}
                      style={{ fontFamily: "inherit", letterSpacing: ".02em" }}>
                      {ls.map((l, k) => <tspan key={k} x={90} dy={k === 0 ? (ls.length > 1 ? -fs * 0.55 : 0) : fs * 1.1}>{l}</tspan>)}
                    </text>
                  </g>
                </g>
              );
            })}
            {/* bolitas del borde */}
            {Array.from({ length: Math.max(n * 2, 12) }).map((_, i, arr) => {
              const [x, y] = punto((360 / arr.length) * i, 95);
              return <circle key={i} cx={x} cy={y} r={2.1} fill="#fff" opacity={0.9} />;
            })}
          </svg>
        </motion.div>
      </div>
      {/* centro */}
      <div className="absolute left-1/2 top-1/2 grid size-[22%] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-4 border-amber-300 bg-white shadow-lg" style={{ fontSize: tam * 0.09 }}>{centro}</div>
      {/* flecha */}
      <svg viewBox="0 0 40 48" className="absolute left-1/2 top-[-5%] w-[13%] -translate-x-1/2 drop-shadow-[0_3px_4px_rgba(0,0,0,.35)]">
        <path d="M20 46 L4 12 A18 18 0 1 1 36 12 Z" fill="#ef4444" stroke="#fff" strokeWidth={3} />
        <circle cx={20} cy={16} r={6} fill="#fff" />
      </svg>
    </div>
  );
}

/** Ángulo final para que la casilla `i` (de `n`) quede bajo la flecha, después de varias vueltas */
export function anguloFinal(actual: number, i: number, n: number, vueltas = 6) {
  const seg = 360 / n;
  const destino = 360 - (i + 0.5) * seg + (Math.random() - 0.5) * seg * 0.6; // no siempre en el centro exacto de la casilla
  const resto = (((destino - actual) % 360) + 360) % 360;
  return actual + vueltas * 360 + resto;
}
