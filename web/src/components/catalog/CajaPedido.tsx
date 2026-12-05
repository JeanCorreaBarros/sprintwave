"use client";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { WhatsAppIcon } from "../ui/WhatsAppIcon";

/** Cuánto dura la animación completa (el pedido se crea mientras tanto) */
export const DURACION_CAJA = 3700;

const TEXTOS: [number, string, string][] = [
  [0, "Guardando tu pedido en la caja…", "Empacamos cada producto con cuidado 📦"],
  [1600, "Cerrando y sellando la caja…", "Cinta, etiqueta y listo para salir"],
  [2750, "¡Enviándolo por WhatsApp!", "Ya casi está listo 🚀"],
];

/* ---------- geometría de la caja (vista 3/4) ---------- */
type Pt = [number, number];
const camino = (...p: Pt[]) => `M${p.map(([x, y]) => `${x} ${y}`).join(" L")} Z`;
const mas = ([x, y]: Pt, dx: number, dy: number): Pt => [x + dx, y + dy];
// esquinas de arriba: adelante-izq, adelante-der, atrás-der, atrás-izq
const A: Pt = [56, 128], B: Pt = [176, 128], C: Pt = [216, 104], D: Pt = [96, 104];
const ALTO = 78;
const abajo = (p: Pt) => mas(p, 0, ALTO);
const centroA: Pt = [116, 128], centroD: Pt = [156, 104];

// solapas: abiertas → cerradas (mismo número de puntos para que se animen)
const SOLAPA = {
  frente: { abierta: camino(A, B, mas(B, -10, 30), mas(A, -10, 30)), cerrada: camino(A, B, mas(B, 20, -12), mas(A, 20, -12)) },
  atras: { abierta: camino(D, C, mas(C, 8, -42), mas(D, 8, -42)), cerrada: camino(D, C, mas(C, -20, 12), mas(D, -20, 12)) },
  izq: { abierta: camino(A, D, mas(D, -50, -26), mas(A, -50, -26)), cerrada: camino(A, D, centroD, centroA) },
  der: { abierta: camino(B, C, mas(C, 50, -26), mas(B, 50, -26)), cerrada: camino(B, C, centroD, centroA) },
};

/** Animación: los productos caen en una caja de cartón, se cierra, se sella y sale volando hacia WhatsApp */
export function CajaPedido({ fotos }: { fotos: string[] }) {
  const quieto = useReducedMotion();
  const [paso, setPaso] = useState(0);
  useEffect(() => {
    const ts = TEXTOS.slice(1).map(([t], i) => setTimeout(() => setPaso(i + 1), t));
    return () => ts.forEach(clearTimeout);
  }, []);
  const imgs = (fotos.length ? fotos : [""]).slice(0, 3);
  const T = { frente: 1.55, atras: 1.6, lados: 1.85, cinta: 2.2, etiqueta: 2.45, vuelo: 2.85 };
  const solapa = (s: keyof typeof SOLAPA, t: number) => ({
    initial: { d: SOLAPA[s].abierta }, animate: { d: SOLAPA[s].cerrada },
    transition: { delay: t, duration: 0.32, ease: [0.5, 0, 0.3, 1.25] as const },
  });

  return (
    <div className="grid place-items-center gap-3 px-5 pb-7 pt-5 text-center">
      <div className="relative h-[250px] w-[290px]">
        {/* WhatsApp que recibe la caja */}
        <motion.div className="absolute right-1 top-1 z-10 grid size-[58px] place-items-center rounded-full bg-wa text-white shadow-[0_10px_26px_rgba(31,168,85,.45)]"
          initial={{ scale: 0, opacity: 0 }} animate={{ scale: [0, 1.15, 1, 1, 1.3, 1], opacity: 1 }}
          transition={{ duration: 3.6, times: [0.62, 0.68, 0.72, 0.9, 0.95, 1] }}>
          <WhatsAppIcon size={30} />
          <motion.span className="absolute inset-0 rounded-full border-[3px] border-wa" initial={{ scale: 1, opacity: 0 }}
            animate={{ scale: [1, 2], opacity: [0.9, 0] }} transition={{ delay: 3.4, duration: 0.7 }} />
          <motion.span className="absolute -bottom-1 -right-1 grid size-6 place-items-center rounded-full bg-white text-[13px] font-black text-wa shadow"
            initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 3.45, type: "spring", stiffness: 500 }}>✓</motion.span>
        </motion.div>

        {/* líneas de velocidad */}
        {!quieto && [0, 1, 2].map((k) => (
          <motion.span key={k} className="absolute h-[3px] rounded-full bg-gradient-to-r from-transparent to-[#c8955c]"
            style={{ left: 120 + k * 10, top: 120 - k * 14, width: 70, rotate: -38 }}
            initial={{ opacity: 0, scaleX: 0 }} animate={{ opacity: [0, 1, 0], scaleX: [0, 1, 1], x: [0, 30, 60] }}
            transition={{ delay: T.vuelo + 0.12 + k * 0.05, duration: 0.45 }} />
        ))}

        {/* sombra en el piso */}
        <motion.span className="absolute left-[62px] top-[206px] h-5 w-[170px] rounded-[50%] bg-black/25 blur-md"
          animate={{ opacity: [0, 1, 1, 0], scaleX: [0.6, 1, 1, 0.2] }} transition={{ duration: 3.4, times: [0, 0.08, 0.84, 0.95] }} />

        {/* la caja completa (vuela junta) */}
        <motion.svg viewBox="0 0 280 230" className="absolute inset-x-0 top-2 overflow-visible" style={{ originX: "50%", originY: "80%" }}
          initial={{ scale: 0.6, opacity: 0, y: 20 }}
          animate={quieto ? { scale: 1, opacity: 1, y: 0 } : {
            scale: [0.6, 1.04, 1, 1, 1, 1, 0.16], opacity: [0, 1, 1, 1, 1, 1, 0], y: [20, 0, 0, 0, 0, 0, -170],
            x: [0, 0, 0, -5, 5, 0, 120], rotate: [0, 0, 0, -3, 3, 0, 20],
          }}
          transition={{ duration: 3.45, times: [0, 0.07, 0.1, 0.84, 0.87, 0.9, 1], ease: "easeInOut" }}>
          <defs>
            <linearGradient id="cj-frente" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d3a06a" /><stop offset="1" stopColor="#b8834c" /></linearGradient>
            <linearGradient id="cj-lado" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#a8723f" /><stop offset="1" stopColor="#8c5d31" /></linearGradient>
            <linearGradient id="cj-dentro" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5a3a1c" /><stop offset="1" stopColor="#7d5329" /></linearGradient>
            <linearGradient id="cj-solapa" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e0b07a" /><stop offset="1" stopColor="#c99459" /></linearGradient>
            <linearGradient id="cj-solapa2" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d9a76f" /><stop offset="1" stopColor="#b98148" /></linearGradient>
            {/* lo que se ve de los productos: por encima de la boca de la caja */}
            <clipPath id="cj-hueco"><path d={camino(A, [A[0], -320], [C[0], -320], C, B)} /></clipPath>
            {/* corrugado del cartón */}
            <pattern id="cj-onda" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 3 Q1.5 0 3 3 T6 3" fill="none" stroke="#8a5a2b" strokeOpacity=".18" strokeWidth=".8" /></pattern>
            <linearGradient id="cj-cinta" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#8f5a22" stopOpacity=".92" /><stop offset=".35" stopColor="#c98b45" stopOpacity=".9" /><stop offset=".5" stopColor="#f0c98f" stopOpacity=".95" /><stop offset=".65" stopColor="#c98b45" stopOpacity=".9" /><stop offset="1" stopColor="#8f5a22" stopOpacity=".92" /></linearGradient>
          </defs>

          {/* cara del lado */}
          <path d={camino(B, C, abajo(C), abajo(B))} fill="url(#cj-lado)" />
          <path d={camino(B, C, abajo(C), abajo(B))} fill="url(#cj-onda)" />
          {/* el hueco de adentro */}
          <path d={camino(A, B, C, D)} fill="url(#cj-dentro)" />
          <path d={camino(D, C, mas(C, 0, 26), mas(D, 0, 26))} fill="#4a2f15" opacity=".55" />
          {/* solapa de atrás */}
          <motion.path {...solapa("atras", T.atras)} fill="url(#cj-solapa2)" stroke="#a87440" strokeWidth=".6" />

          {/* productos que caen adentro */}
          {/* se hunden y desaparecen bajo las solapas al cerrar; nunca se ven por fuera de la caja */}
          <motion.g clipPath="url(#cj-hueco)" initial={{ y: 0, opacity: 1 }} animate={{ y: 16, opacity: 0 }}
            transition={{ y: { delay: T.frente - 0.15, duration: 0.4 }, opacity: { delay: T.lados + 0.12, duration: 0.2 } }}>
          {imgs.map((src, i) => (
            <motion.g key={i} initial={{ y: -200, opacity: 0, rotate: (i - 1) * 16 }}
              animate={{ y: [-200, 6, 0], opacity: [0, 1, 1], rotate: (i - 1) * 7 }}
              transition={{ delay: 0.3 + i * 0.36, duration: 0.55, times: [0, 0.8, 1], ease: "easeIn" }}
              style={{ originX: 0.5, originY: 0.5 }}>
              <foreignObject x={82 + i * 34} y={94 + (i % 2) * 5} width="44" height="44">
                <div style={{ width: 44, height: 44, borderRadius: 9, overflow: "hidden", background: "#fff", border: "2px solid #fff", boxShadow: "0 4px 10px rgba(0,0,0,.35)" }}>
                  {src
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={src} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    : <div style={{ display: "grid", placeItems: "center", height: "100%", fontSize: 26 }}>👟</div>}
                </div>
              </foreignObject>
            </motion.g>
          ))}
          </motion.g>

          {/* cara de adelante */}
          <path d={camino(A, B, abajo(B), abajo(A))} fill="url(#cj-frente)" />
          <path d={camino(A, B, abajo(B), abajo(A))} fill="url(#cj-onda)" />
          <path d={`M${A[0]} ${A[1] + 1} L${B[0]} ${B[1] + 1}`} stroke="#8a5a2b" strokeOpacity=".5" strokeWidth="2" />
          <path d={`M${B[0]} ${B[1]} L${abajo(B)[0]} ${abajo(B)[1]}`} stroke="#7a4f24" strokeOpacity=".35" strokeWidth="1.5" />
          {/* impresos del cartón */}
          <g fill="#6b4320" opacity=".55">
            <text x="66" y="196" fontSize="8" fontWeight="900" letterSpacing="2" fontFamily="Arial, sans-serif">FRÁGIL</text>
            <path d="M68 172 l4 -6 l4 6 h-2.5 v6 h-3 v-6z M78 172 l4 -6 l4 6 h-2.5 v6 h-3 v-6z" />
            <circle cx="160" cy="190" r="6" fill="none" stroke="#6b4320" strokeWidth="1.4" />
            <path d="M157 190 l3 -3 l3 3" fill="none" stroke="#6b4320" strokeWidth="1.4" />
          </g>

          {/* solapas de los lados y la de adelante */}
          <motion.path {...solapa("izq", T.lados)} fill="url(#cj-solapa)" stroke="#a87440" strokeWidth=".6" />
          <motion.path {...solapa("der", T.lados + 0.06)} fill="url(#cj-solapa2)" stroke="#a87440" strokeWidth=".6" />
          <motion.path {...solapa("frente", T.frente)} fill="url(#cj-solapa)" stroke="#a87440" strokeWidth=".6" />
          {/* la unión de las solapas cerradas */}
          <motion.path d={`M${centroA[0]} ${centroA[1]} L${centroD[0]} ${centroD[1]}`} stroke="#7a4f24" strokeWidth="1.2"
            initial={{ opacity: 0 }} animate={{ opacity: 0.6 }} transition={{ delay: T.lados + 0.3 }} />

          {/* cinta: arriba y bajando por el frente */}
          <motion.path d={`M${centroD[0] + 7} ${centroD[1] - 4} L${centroA[0] + 7} ${centroA[1] - 4} L${centroA[0] - 7} ${centroA[1] + 4} L${centroD[0] - 7} ${centroD[1] + 4} Z`}
            fill="url(#cj-cinta)" stroke="#6e4319" strokeOpacity=".55" strokeWidth=".7" initial={{ opacity: 0, scale: 0.4 }} animate={{ opacity: 1, scale: 1 }} style={{ originX: 0.5, originY: 0.5 }}
            transition={{ delay: T.cinta, duration: 0.22 }} />
          <motion.rect x={centroA[0] - 8} y={centroA[1]} width="16" height="34" fill="url(#cj-cinta)" stroke="#6e4319" strokeOpacity=".55" strokeWidth=".7" style={{ originY: 0 }}
            initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ delay: T.cinta + 0.18, duration: 0.2 }} />

          {/* etiqueta de envío con WhatsApp */}
          <motion.g initial={{ scale: 0, rotate: -12, opacity: 0 }} animate={{ scale: [0, 1.25, 1], rotate: [-12, 4, -2], opacity: 1 }}
            transition={{ delay: T.etiqueta, duration: 0.38 }} style={{ originX: 0.5, originY: 0.5 }}>
            <rect x="120" y="160" width="46" height="36" rx="3" fill="#fbfaf6" stroke="#d8d2c2" />
            <circle cx="131" cy="171" r="7" fill="#1fa855" />
            <path d="M128 174.5 l1-2.6a4 4 0 1 1 1.6 1.5z" fill="#fff" />
            <rect x="141" y="166" width="20" height="2.6" rx="1" fill="#333" />
            <rect x="141" y="171" width="15" height="2.2" rx="1" fill="#999" />
            <g fill="#222">{[0, 2, 3, 5, 7, 8, 10, 12, 13, 15, 17, 18, 20, 22, 24, 25, 27, 29, 30, 32, 34].map((x) => <rect key={x} x={124 + x * 1.15} y="182" width={x % 3 ? 0.7 : 1.3} height="9" />)}</g>
          </motion.g>
        </motion.svg>
      </div>

      <div className="min-h-[50px]">
        <motion.p key={paso} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="font-display text-lg font-extrabold">{TEXTOS[paso][1]}</motion.p>
        <motion.p key={"s" + paso} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} className="text-sm text-muted">{TEXTOS[paso][2]}</motion.p>
      </div>
      <div className="flex gap-1.5">
        {TEXTOS.map((_, i) => <span key={i} className={`h-1.5 rounded-full transition-all duration-300 ${i <= paso ? "w-6 bg-wa" : "w-1.5 bg-line"}`} />)}
      </div>
    </div>
  );
}
