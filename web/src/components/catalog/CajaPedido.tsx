"use client";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { WhatsAppIcon } from "../ui/WhatsAppIcon";

/** Cuánto dura la animación completa (el pedido se crea mientras tanto) */
export const DURACION_CAJA = 3700;

const TEXTOS: [number, string, string][] = [
  [0, "Guardando tu pedido en la caja…", "Empacamos cada producto con cuidado 📦"],
  [1500, "Cerrando y sellando la caja…", "Cinta, etiqueta y listo para salir"],
  [2750, "¡Enviándolo por WhatsApp!", "Ya casi está listo 🚀"],
];

/* ---------- geometría: cubo de cartón visto desde la esquina ---------- */
type Pt = [number, number];
const camino = (...p: Pt[]) => `M${p.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(" L")} Z`;
const mas = ([x, y]: Pt, [dx, dy]: Pt, k = 1): Pt => [x + dx * k, y + dy * k];
const menos = ([x, y]: Pt, [dx, dy]: Pt): Pt => [x - dx, y - dy];
const entre = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const resta = (a: Pt, b: Pt): Pt => [a[0] - b[0], a[1] - b[1]];
// esquinas de la boca: izquierda, adelante, derecha, atrás
const L: Pt = [44, 82], F: Pt = [124, 112], R: Pt = [220, 86], K: Pt = [140, 56];
const ALTO = 100;
const ab = (p: Pt) => mas(p, [0, ALTO]);
const M1 = entre(L, K), M2 = entre(F, R); // la línea donde se juntan las solapas largas
const ANCHO_CINTA: Pt = [8.7, -2.35]; // medio ancho de la cinta, a lo largo de F→R

// solapas: abiertas (hacia afuera) → cerradas, con los mismos 4 puntos para que se animen
const SOLAPA = {
  // larga, adelante-izquierda (bisagra L–F)
  fl: { a: camino(L, F, mas(F, [-34, 30]), mas(L, [-34, 30])), c: camino(L, F, M2, M1) },
  // corta, adelante-derecha (bisagra F–R)
  fr: { a: camino(F, R, mas(R, [34, 28]), mas(F, [34, 28])), c: camino(F, R, mas(R, resta(L, F), 0.42), mas(F, resta(L, F), 0.42)) },
  // larga, atrás-derecha (bisagra K–R)
  br: { a: camino(K, R, mas(R, [18, -56]), mas(K, [18, -56])), c: camino(K, R, M2, M1) },
  // corta, atrás-izquierda (bisagra K–L)
  bl: { a: camino(K, L, mas(L, [-22, -54]), mas(K, [-22, -54])), c: camino(K, L, mas(L, resta(R, K), 0.42), mas(K, resta(R, K), 0.42)) },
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
  const T = { fr: 1.45, bl: 1.52, br: 1.75, fl: 1.85, cinta: 2.2, etiqueta: 2.45, vuelo: 2.85 };
  const solapa = (s: keyof typeof SOLAPA, t: number) => ({
    initial: { d: SOLAPA[s].a }, animate: { d: SOLAPA[s].c },
    transition: { delay: t, duration: 0.34, ease: [0.55, 0, 0.3, 1.15] as const },
  });
  // las solapas de atrás quedan detrás de los productos mientras caen; al cerrar pasan por encima
  const encima = (t: number) => ({ initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { delay: t, duration: 0.01 } });
  const bordes = { stroke: "#946235", strokeWidth: 0.7, strokeLinejoin: "round" as const };

  return (
    <div className="grid place-items-center gap-3 px-5 pb-7 pt-5 text-center">
      <div className="relative h-[256px] w-[290px]">
        {/* WhatsApp que recibe la caja */}
        <motion.div className="absolute right-0 top-0 z-10 grid size-[58px] place-items-center rounded-full bg-wa text-white shadow-[0_10px_26px_rgba(31,168,85,.45)]"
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
            style={{ left: 110 + k * 12, top: 120 - k * 16, width: 74, rotate: -38 }}
            initial={{ opacity: 0, scaleX: 0 }} animate={{ opacity: [0, 1, 0], scaleX: [0, 1, 1], x: [0, 30, 60] }}
            transition={{ delay: T.vuelo + 0.12 + k * 0.05, duration: 0.45 }} />
        ))}

        {/* sombra en el piso */}
        <motion.span className="absolute left-[34px] top-[200px] h-7 w-[214px] rounded-[50%] bg-black/30 blur-lg"
          animate={{ opacity: [0, 1, 1, 0], scaleX: [0.6, 1, 1, 0.2] }} transition={{ duration: 3.4, times: [0, 0.08, 0.84, 0.95] }} />

        {/* la caja completa (vuela junta) */}
        <motion.svg viewBox="0 0 280 230" className="absolute inset-x-0 top-2 overflow-visible" style={{ originX: "45%", originY: "85%" }}
          initial={{ scale: 0.6, opacity: 0, y: 20 }}
          animate={quieto ? { scale: 1, opacity: 1, y: 0 } : {
            scale: [0.6, 1.04, 1, 1, 1, 1, 0.16], opacity: [0, 1, 1, 1, 1, 1, 0], y: [20, 0, 0, 0, 0, 0, -170],
            x: [0, 0, 0, -5, 5, 0, 120], rotate: [0, 0, 0, -3, 3, 0, 20],
          }}
          transition={{ duration: 3.45, times: [0, 0.07, 0.1, 0.84, 0.87, 0.9, 1], ease: "easeInOut" }}>
          <defs>
            <linearGradient id="cj-izq" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stopColor="#cf9a62" /><stop offset="1" stopColor="#b9834c" /></linearGradient>
            <linearGradient id="cj-der" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#b57f49" /><stop offset="1" stopColor="#9a6838" /></linearGradient>
            <linearGradient id="cj-tapa" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#dcaa73" /><stop offset="1" stopColor="#cc965e" /></linearGradient>
            <linearGradient id="cj-tapa2" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d6a26a" /><stop offset="1" stopColor="#c48d55" /></linearGradient>
            <linearGradient id="cj-hondo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".45" /></linearGradient>
            <linearGradient id="cj-cinta" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#efe2c4" /><stop offset=".5" stopColor="#f7eeda" /><stop offset="1" stopColor="#e4d3ad" /></linearGradient>
            <clipPath id="cj-boca"><path d={camino(L, F, R, K)} /></clipPath>
            {/* los productos solo se ven por encima de la boca (nunca por fuera de la caja) */}
            <clipPath id="cj-hueco"><path d={camino(F, L, [L[0], -320], [R[0], -320], R)} /></clipPath>
          </defs>

          {/* adentro de la caja: las dos paredes del fondo, con sombra */}
          <g clipPath="url(#cj-boca)">
            <path d={camino(L, K, ab(K), ab(L))} fill="#8a5a2d" />
            <path d={camino(K, R, ab(R), ab(K))} fill="#a06d3b" />
            <path d={camino(L, K, R, F)} fill="url(#cj-hondo)" />
          </g>

          {/* solapas de atrás (abiertas, detrás de lo que cae) */}
          <motion.path {...solapa("bl", T.bl)} fill="url(#cj-tapa)" {...bordes} />
          <motion.path {...solapa("br", T.br)} fill="url(#cj-tapa2)" {...bordes} />

          {/* productos que caen adentro; se hunden y desaparecen al cerrar */}
          <motion.g clipPath="url(#cj-hueco)" initial={{ y: 0, opacity: 1 }} animate={{ y: 44, opacity: 0 }}
            transition={{ y: { delay: T.fr - 0.15, duration: 0.45 }, opacity: { delay: T.br, duration: 0.2 } }}>
            {imgs.map((src, i) => (
              <motion.g key={i} initial={{ y: -200, opacity: 0, rotate: (i - 1) * 16 }}
                animate={{ y: [-200, 6, 0], opacity: [0, 1, 1], rotate: (i - 1) * 7 }}
                transition={{ delay: 0.3 + i * 0.34, duration: 0.55, times: [0, 0.8, 1], ease: "easeIn" }}
                style={{ originX: 0.5, originY: 0.5 }}>
                <foreignObject x={94 + i * 32} y={56 + (i % 2) * 6} width="44" height="44">
                  <div style={{ width: 44, height: 44, borderRadius: 9, overflow: "hidden", background: "#fff", border: "2px solid #fff", boxShadow: "0 4px 10px rgba(0,0,0,.35)" }}>
                    {src
                      // eslint-disable-next-line @next/next/no-img-element
                      ? <img src={src} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                      : <div style={{ display: "grid", placeItems: "center", height: "100%", fontSize: 24 }}>👟</div>}
                  </div>
                </foreignObject>
              </motion.g>
            ))}
          </motion.g>

          {/* cara izquierda */}
          <path d={camino(L, F, ab(F), ab(L))} fill="url(#cj-izq)" />
          {/* cara derecha */}
          <path d={camino(F, R, ab(R), ab(F))} fill="url(#cj-der)" />
          {/* bordes: arista de adelante con luz, bordes de abajo con sombra */}
          <path d={`M${F[0]} ${F[1]} L${ab(F)[0]} ${ab(F)[1]}`} stroke="#e7bb86" strokeWidth="1.3" strokeOpacity=".8" />
          <path d={`M${ab(L)[0]} ${ab(L)[1]} L${ab(F)[0]} ${ab(F)[1]} L${ab(R)[0]} ${ab(R)[1]}`} fill="none" stroke="#7b5129" strokeWidth="1.2" strokeOpacity=".5" />
          <path d={`M${L[0]} ${L[1]} L${F[0]} ${F[1]} L${R[0]} ${R[1]}`} fill="none" stroke="#8d5d2f" strokeWidth=".9" strokeOpacity=".6" />

          {/* impresos en la cara derecha: copa (frágil) y flechas (este lado arriba) */}
          <g transform={`matrix(0.965 -0.261 0 1 ${F[0]} ${F[1]})`} fill="none" stroke="#5e3b1b" strokeOpacity=".7" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M52 58 h12 q0 11 -6 13 q-6 -2 -6 -13z M58 71 v9 M53 81 h10" />
            <path d="M52 66 l5 -2" strokeWidth="1.4" />
            <path d="M74 82 v-21 M70 65 l4 -4 l4 4 M84 82 v-21 M80 65 l4 -4 l4 4 M70 86 h18" />
          </g>

          {/* solapas cerrándose: las cortas primero, luego las largas encima */}
          <motion.g {...encima(T.bl)}><motion.path {...solapa("bl", T.bl)} fill="url(#cj-tapa)" {...bordes} /></motion.g>
          <motion.path {...solapa("fr", T.fr)} fill="url(#cj-tapa2)" {...bordes} />
          <motion.g {...encima(T.br)}><motion.path {...solapa("br", T.br)} fill="url(#cj-tapa2)" {...bordes} /></motion.g>
          <motion.path {...solapa("fl", T.fl)} fill="url(#cj-tapa)" {...bordes} />
          {/* la unión de las solapas cerradas */}
          <motion.path d={`M${M1[0]} ${M1[1]} L${M2[0]} ${M2[1]}`} stroke="#7a4f24" strokeWidth="1.1"
            initial={{ opacity: 0 }} animate={{ opacity: 0.55 }} transition={{ delay: T.fl + 0.3 }} />

          {/* cinta: a lo largo de la tapa y bajando por la cara derecha */}
          <motion.path d={camino(menos(M1, ANCHO_CINTA), menos(M2, ANCHO_CINTA), mas(M2, ANCHO_CINTA), mas(M1, ANCHO_CINTA))}
            fill="url(#cj-cinta)" stroke="#c9b48a" strokeWidth=".6" initial={{ opacity: 0, scaleX: 0 }} animate={{ opacity: 1, scaleX: 1 }}
            style={{ originX: 0, originY: 0.5 }} transition={{ delay: T.cinta, duration: 0.25, ease: "easeOut" }} />
          <motion.path d={camino(menos(M2, ANCHO_CINTA), mas(M2, ANCHO_CINTA), mas(mas(M2, ANCHO_CINTA), [0, 46]), mas(menos(M2, ANCHO_CINTA), [0, 46]))}
            fill="url(#cj-cinta)" stroke="#c9b48a" strokeWidth=".6" initial={{ scaleY: 0 }} animate={{ scaleY: 1 }}
            style={{ originX: 0.5, originY: 0 }} transition={{ delay: T.cinta + 0.22, duration: 0.18 }} />

          {/* etiqueta de envío con WhatsApp, pegada en la cara izquierda */}
          <g transform={`matrix(0.937 0.351 0 1 ${L[0]} ${L[1]})`}>
            <motion.g initial={{ scale: 0, opacity: 0 }} animate={{ scale: [0, 1.2, 1], opacity: 1 }}
              transition={{ delay: T.etiqueta, duration: 0.36 }} style={{ originX: 0.5, originY: 0.5 }}>
              <rect x="16" y="20" width="36" height="44" rx="2" fill="#fbfaf6" stroke="#ddd6c6" strokeWidth=".8" />
              <circle cx="25" cy="29" r="5.5" fill="#1fa855" />
              <path d="M22.7 31.6 l.8-2a3.1 3.1 0 1 1 1.2 1.1z" fill="#fff" />
              <rect x="33" y="25.5" width="15" height="2.2" rx="1" fill="#333" />
              <rect x="33" y="30" width="11" height="1.8" rx=".9" fill="#999" />
              <rect x="20" y="38" width="28" height="1.6" rx=".8" fill="#bbb" />
              <rect x="20" y="42" width="22" height="1.6" rx=".8" fill="#bbb" />
              <g fill="#222">{[0, 2, 3, 5, 7, 8, 10, 12, 13, 15, 17, 18, 20, 22, 23].map((x) => <rect key={x} x={20 + x * 1.15} y="48" width={x % 3 ? 0.7 : 1.3} height="11" />)}</g>
            </motion.g>
          </g>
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
