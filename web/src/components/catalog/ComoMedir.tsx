"use client";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { cmTxt } from "@/lib/format";

// Escena vista desde arriba: pared a la izquierda, hoja en el piso, pie con el talón contra la pared
const PARED = 34, PUNTA = 262, Y = 100;
// Planta del pie dibujada de pie (dedos arriba, talón abajo) y girada para quedar acostada sobre la hoja:
// el talón toca la pared y la punta del dedo gordo llega a PUNTA.
const PIE = "M4 66 C2 44 18 34 38 34 C58 34 72 44 72 62 C72 92 66 118 64 142 C62 168 64 190 60 206 C56 222 46 228 36 228 C22 228 12 220 12 204 C12 186 22 170 22 150 C22 128 8 104 4 66 Z";
// dedos: x, y, ancho, alto (del gordo al pequeño)
const DEDOS: [number, number, number, number][] = [[14, 19, 12, 18], [33.5, 16, 6.6, 9.5], [46.5, 21, 5.8, 8.4], [57.5, 28, 5.2, 7.4], [67, 37, 4.6, 6.4]];
const GIRO = `matrix(0 1.24 -1 0 ${PUNTA + 2} ${Y - 38 * 1.24})`;

/**
 * Animación que se repite: 1) hoja contra la pared 2) talón contra la pared 3) marca en la punta 4) medir.
 * `paso` fijo la deja quieta en ese paso; `mini` es la versión pequeña para el banner.
 */
export function ComoMedir({ pasos, cm, talla, mini = false, className = "" }:
  { pasos: string[]; cm: number; talla: string; mini?: boolean; className?: string }) {
  const [paso, setPaso] = useState(0);
  const [pausa, setPausa] = useState(false);
  useEffect(() => {
    if (pausa) return;
    const t = setTimeout(() => setPaso((p) => (p + 1) % 4), paso === 3 ? 3600 : 2400);
    return () => clearTimeout(t);
  }, [paso, pausa]);

  const pieVisible = paso === 1 || paso === 2;
  const tinta = "var(--color-ink, #111)";
  return (
    <div className={className}>
      <div className={`relative overflow-hidden ${mini ? "" : "rounded-2xl border border-line bg-soft/60"}`}>
        <svg viewBox="0 0 300 200" className="block w-full" role="img" aria-label={pasos[paso]}>
          <defs>
            <linearGradient id="pie-piel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f5bb96" /><stop offset="1" stopColor="#eca27c" /></linearGradient>
          </defs>
          {/* piso + pared */}
          <rect x="0" y="0" width="300" height="200" fill={mini ? "transparent" : "#efe9df"} />
          <rect x="0" y="0" width={PARED} height="200" fill="#d8cfc0" />
          <rect x={PARED - 4} y="0" width="4" height="200" fill="#b9ad99" />
          {!mini && <text x={PARED / 2} y="100" fontSize="10" fontWeight="700" fill="#7a6e5c" textAnchor="middle" transform={`rotate(-90 ${PARED / 2} 100)`}>PARED</text>}

          {/* 1. la hoja */}
          <motion.g initial={false} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.5 }}>
            <motion.rect x={PARED} y="38" width="244" height="124" rx="3" fill="#fff" stroke="#d6d0c4" strokeWidth="1.5"
              initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} style={{ originX: 0 }} transition={{ duration: 0.6 }} />
          </motion.g>

          {/* 3. la marca de lápiz en la punta (queda en la hoja) */}
          <motion.line x1={PUNTA} x2={PUNTA} y1="52" y2="148" stroke="#e0362b" strokeWidth="3" strokeLinecap="round" strokeDasharray="6 5"
            initial={false} animate={{ pathLength: paso >= 2 ? 1 : 0, opacity: paso >= 2 ? 1 : 0 }} transition={{ duration: 0.7 }} />

          {/* 2. el pie: entra y se apoya con el talón en la pared */}
          <motion.g initial={false} animate={{ x: pieVisible ? 0 : paso === 3 ? 0 : -260, y: paso === 3 ? -150 : 0, opacity: pieVisible ? 1 : 0 }}
            transition={{ type: "spring", damping: 20, stiffness: 120 }}>
            <g transform={GIRO}>
              {/* sombrita sobre la hoja */}
              <g transform="translate(3 -3)" fill="#000" opacity=".07">
                <path d={PIE} />
                {DEDOS.map(([x, y, w, h], i) => <ellipse key={i} cx={x} cy={y} rx={w} ry={h} />)}
              </g>
              {DEDOS.map(([x, y, w, h], i) => (
                <g key={i}>
                  <ellipse cx={x} cy={y} rx={w} ry={h} fill="url(#pie-piel)" stroke="#e29a72" strokeWidth=".8" />
                  <path d={`M${x - w * 0.55} ${y + h * 0.35} Q${x} ${y + h * 0.6} ${x + w * 0.55} ${y + h * 0.35}`} fill="none" stroke="#dd916a" strokeWidth=".9" strokeLinecap="round" opacity=".55" />
                </g>
              ))}
              <path d={PIE} fill="url(#pie-piel)" stroke="#e29a72" strokeWidth=".8" />
              {/* pliegue bajo los dedos, arco y talón */}
              <path d="M8 50 C24 40 50 40 69 52" fill="none" stroke="#dc8e66" strokeWidth="1.1" strokeLinecap="round" opacity=".5" />
              <path d="M24 112 C30 132 32 152 28 176" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".18" />
              <ellipse cx="38" cy="204" rx="17" ry="14" fill="#e0916a" opacity=".22" />
            </g>
          </motion.g>

          {/* lápiz */}
          <motion.g initial={false} animate={{ opacity: paso === 2 ? 1 : 0, y: paso === 2 ? [ -30, 30, -30 ] : 0 }}
            transition={{ y: { duration: 1.6, repeat: Infinity, ease: "easeInOut" }, opacity: { duration: 0.3 } }}>
            <g transform={`translate(${PUNTA + 2} 100) rotate(35)`}>
              <rect x="0" y="-4" width="46" height="8" rx="1.5" fill="#f5b700" />
              <rect x="38" y="-4" width="8" height="8" fill="#e78fa0" />
              <path d="M0 -4 L-10 0 L0 4 Z" fill="#e9c99a" /><path d="M-6 -1.6 L-10 0 L-6 1.6 Z" fill="#333" />
            </g>
          </motion.g>

          {/* 4. la regla y la medida (se monta en cada vuelta para que la animación arranque de cero) */}
          <AnimatePresence>
            {paso === 3 && (
              <motion.g key="regla" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}>
                <rect x={PARED} y="86" width={PUNTA - PARED + 14} height="28" rx="3" fill="#ffe08a" stroke="#c9a227" />
                {Array.from({ length: 23 }, (_, i) => (
                  <line key={i} x1={PARED + 6 + i * 10} x2={PARED + 6 + i * 10} y1="86" y2={i % 5 === 0 ? 100 : 93} stroke="#7a5d00" strokeWidth="1.2" />
                ))}
                <motion.line x1={PARED} y1="128" y2="128" stroke={tinta} strokeWidth="3" strokeLinecap="round"
                  initial={{ x2: PARED }} animate={{ x2: PUNTA }} transition={{ duration: 1.1, ease: "easeOut", delay: 0.3 }} />
                <path d={`M${PARED + 1} 122 L${PARED + 1} 134`} stroke={tinta} strokeWidth="3" />
                <motion.path d={`M${PUNTA} 122 L${PUNTA} 134`} stroke={tinta} strokeWidth="3" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.3 }} />
              </motion.g>
            )}
          </AnimatePresence>
          <AnimatePresence>
            {paso === 3 && (
              <motion.g key="res" initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
                transition={{ delay: 1.3, type: "spring", damping: 14 }} style={{ originX: "148px", originY: "160px" }}>
                <rect x="86" y="142" width="124" height="34" rx="17" fill={tinta} />
                <text x="148" y="164" fontSize="15" fontWeight="800" fill="#fff" textAnchor="middle">{cmTxt(cm)} = Talla {talla}</text>
              </motion.g>
            )}
          </AnimatePresence>

          {/* número del paso */}
          {!mini && (
            <g>
              <circle cx="280" cy="20" r="13" fill={tinta} />
              <text x="280" y="25" fontSize="13" fontWeight="800" fill="#fff" textAnchor="middle">{paso + 1}</text>
            </g>
          )}
        </svg>
      </div>
      {!mini && (
        <>
          <AnimatePresence mode="wait">
            <motion.p key={paso} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
              className="mt-2.5 min-h-[2.6em] text-center text-[14.5px] font-semibold leading-snug">
              <span className="text-muted">Paso {paso + 1}.</span> {pasos[paso]}
            </motion.p>
          </AnimatePresence>
          <div className="mt-1 flex items-center justify-center gap-2">
            {pasos.map((_, i) => (
              <button key={i} aria-label={`Ver paso ${i + 1}`} onClick={() => { setPaso(i); setPausa(true); }}
                className={`h-2 rounded-full transition-all ${i === paso ? "w-6 bg-ink" : "w-2 bg-line"}`} />
            ))}
            {pausa && <button onClick={() => setPausa(false)} className="ml-1 text-[12px] font-semibold underline underline-offset-2">Reanudar</button>}
          </div>
        </>
      )}
    </div>
  );
}

/** Ejemplo para la animación: la talla del medio de tu tabla */
export const ejemploTabla = (tabla: [string, number][]) => {
  const [t, c] = tabla[Math.floor(tabla.length / 2)] || ["37", 24.5];
  return { talla: t, cm: c };
};
