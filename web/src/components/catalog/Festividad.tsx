"use client";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { temporadaVigente, type Efecto, type Intensidad, type Temporada } from "@/lib/temporada";

type Vig = NonNullable<ReturnType<typeof temporadaVigente>>;

/**
 * Temporada que se ve en la tienda. Dentro de la vista previa del panel (iframe),
 * el panel manda la temporada que estás armando por postMessage, sin guardarla.
 */
export function useTemporada(guardada?: Temporada) {
  const [prev, setPrev] = useState<Temporada | null>(null);
  useEffect(() => {
    if (window.parent === window) return;
    const on = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.data?.tipo !== "temporada-preview") return;
      setPrev(e.data.t as Temporada);
    };
    window.addEventListener("message", on);
    window.parent.postMessage({ tipo: "temporada-lista" }, location.origin);
    return () => window.removeEventListener("message", on);
  }, []);
  return temporadaVigente(prev ?? guardada);
}

/** Colores de la festividad (si el efecto "colores" está encendido) */
export function coloresTemporada(v: Vig | null) {
  const c = v?.efectos.find((e) => e.tipo === "colores")?.paleta;
  return c ? { principal: c[0], fondo: c[1] } : null;
}

const cuantos = (i: Intensidad) => (i === "suave" ? 0.55 : i === "mucha" ? 1.7 : 1);
function useMovimientoReducido() {
  const [r, setR] = useState(false);
  useEffect(() => { const m = matchMedia("(prefers-reduced-motion: reduce)"); setR(m.matches); }, []);
  return r;
}

/** Cinta con el mensaje de la temporada (va arriba de la barra) */
export function CintaTemporada({ v }: { v: Vig | null }) {
  if (!v || !v.efectos.some((e) => e.tipo === "cinta")) return null;
  const col = coloresTemporada(v)?.principal || v.efectos.find((e) => e.paleta)?.paleta?.[0] || "#111";
  const txt = v.t.mensaje || v.f.mensaje;
  return (
    <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} className="relative overflow-hidden text-white" style={{ background: col }}>
      <motion.span aria-hidden className="absolute inset-y-0 w-1/4 bg-gradient-to-r from-transparent via-white/25 to-transparent"
        animate={{ x: ["-120%", "520%"] }} transition={{ repeat: Infinity, duration: 3.2, ease: "easeInOut", repeatDelay: 2 }} />
      <p className="relative px-3 py-1.5 text-center text-[12.5px] font-semibold tracking-wide md:text-[13.5px]">{txt}</p>
    </motion.div>
  );
}

/** Todo lo animado: cosas que caen, fuegos, luces, algo que vuela y adornos en las esquinas */
export function EfectosTemporada({ v }: { v: Vig | null }) {
  const reducido = useMovimientoReducido();
  if (!v) return null;
  const de = (t: Efecto["tipo"]) => v.efectos.filter((e) => e.tipo === t);
  const caida = de("caida"), fuegos = de("fuegos"), vuelos = de("vuelo");
  return (
    <>
      {!reducido && (caida.length > 0 || fuegos.length > 0) && <Lienzo key={v.f.id + caida.map((e) => e.id).join() + fuegos.length + v.t.intensidad} caida={caida} fuegos={fuegos[0]} intensidad={v.t.intensidad} />}
      {!reducido && vuelos.length > 0 && <Vuelos key={v.f.id + vuelos.map((e) => e.id).join() + v.t.intensidad} vuelos={vuelos} intensidad={v.t.intensidad} />}
    </>
  );
}

/** Luces y adornos que cuelgan debajo de la barra de arriba (va dentro del <header>) */
export function DecoHeader({ v }: { v: Vig | null }) {
  const reducido = useMovimientoReducido();
  if (!v) return null;
  const luces = v.efectos.find((e) => e.tipo === "luces"), esquinas = v.efectos.find((e) => e.tipo === "esquinas");
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-full h-0">
      {luces && <Luces paleta={luces.paleta || ["#ffd93b"]} quieto={reducido} />}
      {esquinas?.cosas && <Esquinas cosas={esquinas.cosas} abajo={!!luces} />}
    </div>
  );
}

/* ---------- lienzo: caída + fuegos artificiales ---------- */
type P = { x: number; y: number; vx: number; vy: number; s: number; r: number; vr: number; f: number; c: string; k: string };
type Chispa = { x: number; y: number; vx: number; vy: number; vida: number; c: string };
type Cohete = { x: number; y: number; vy: number; hasta: number; c: string };
const CONFETI = ["#ff4d6d", "#ffd60a", "#4dd2ff", "#7bed9f", "#b46bff", "#ff9f1c"];
const CONFETI_CO = ["#fcd116", "#fcd116", "#003893", "#ce1126"];

function Lienzo({ caida, fuegos, intensidad }: { caida: Efecto[]; fuegos?: Efecto; intensidad: Intensidad }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!;
    const ctx = cv.getContext("2d")!;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    let W = 0, H = 0;
    const medir = () => { W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    medir();
    addEventListener("resize", medir);
    const movil = W < 700;
    // cosas a dibujar: "nieve", "confeti", "confeti-co" o emojis
    const cosas = caida.flatMap((e) => e.cosas || []);
    const total = cosas.length ? Math.round((movil ? 22 : 38) * cuantos(intensidad) * (caida.length > 1 ? 1.15 : 1)) : 0;
    const nueva = (arriba: boolean): P => {
      const k = cosas[Math.floor(Math.random() * cosas.length)];
      const emoji = k !== "nieve" && !k.startsWith("confeti");
      const s = k === "nieve" ? 2 + Math.random() * 3.5 : emoji ? 14 + Math.random() * 12 : 5 + Math.random() * 5;
      return {
        x: Math.random() * W, y: arriba ? -30 - Math.random() * 40 : Math.random() * H,
        vx: (Math.random() - 0.5) * 0.4, vy: k === "nieve" ? 0.4 + Math.random() * 0.8 : emoji ? 0.6 + Math.random() * 0.9 : 1 + Math.random() * 1.3,
        s, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * (emoji ? 0.02 : 0.15), f: Math.random() * 6.28,
        c: k === "confeti-co" ? CONFETI_CO[Math.floor(Math.random() * 4)] : CONFETI[Math.floor(Math.random() * CONFETI.length)], k,
      };
    };
    const ps: P[] = Array.from({ length: total }, () => nueva(false));
    const chispas: Chispa[] = [], cohetes: Cohete[] = [];
    const pal = fuegos?.paleta || CONFETI;
    let proximo = 600, ult = performance.now(), raf = 0;

    const tick = (t: number) => {
      const dt = Math.min(50, t - ult) / 16.7; ult = t;
      ctx.clearRect(0, 0, W, H);
      for (const p of ps) {
        p.f += 0.02 * dt; p.r += p.vr * dt;
        p.x += (p.vx + Math.sin(p.f) * (p.k === "nieve" ? 0.5 : 0.35)) * dt; p.y += p.vy * dt;
        if (p.y > H + 30) Object.assign(p, nueva(true));
        if (p.k === "nieve") {
          ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, 6.28);
          ctx.fillStyle = "#fff"; ctx.shadowColor = "rgba(60,100,160,.55)"; ctx.shadowBlur = 4; ctx.fill(); ctx.shadowBlur = 0;
        } else if (p.k.startsWith("confeti")) {
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.scale(1, Math.cos(p.f * 3));
          ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore();
        } else {
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.sin(p.r) * 0.5); ctx.globalAlpha = 0.9;
          ctx.font = `${p.s}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
          ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(p.k, 0, 0); ctx.restore();
        }
      }
      if (fuegos) {
        proximo -= 16.7 * dt;
        if (proximo <= 0) {
          cohetes.push({ x: W * (0.15 + Math.random() * 0.7), y: H, vy: -(9 + Math.random() * 4), hasta: H * (0.12 + Math.random() * 0.3), c: pal[Math.floor(Math.random() * pal.length)] });
          proximo = (1500 + Math.random() * 1800) / cuantos(intensidad);
        }
        for (let i = cohetes.length - 1; i >= 0; i--) {
          const c = cohetes[i];
          c.y += c.vy * dt; c.vy *= 0.985;
          ctx.fillStyle = c.c; ctx.fillRect(c.x - 1.5, c.y, 3, 8);
          if (c.y <= c.hasta || c.vy > -2) {
            const n = movil ? 34 : 52;
            for (let k = 0; k < n; k++) {
              const a = (k / n) * 6.28, v = 2 + Math.random() * 2.8;
              chispas.push({ x: c.x, y: c.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida: 1, c: Math.random() < 0.7 ? c.c : pal[Math.floor(Math.random() * pal.length)] });
            }
            cohetes.splice(i, 1);
          }
        }
        for (let i = chispas.length - 1; i >= 0; i--) {
          const s = chispas[i];
          s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 0.05 * dt; s.vx *= 0.985; s.vida -= 0.012 * dt;
          if (s.vida <= 0) { chispas.splice(i, 1); continue; }
          ctx.globalAlpha = s.vida; ctx.fillStyle = s.c;
          ctx.beginPath(); ctx.arc(s.x, s.y, 2.2, 0, 6.28); ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); removeEventListener("resize", medir); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- se reinicia con el key
  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-[19] h-full w-full" />;
}

/* ---------- guirnalda de luces ---------- */
function Luces({ paleta, quieto }: { paleta: string[]; quieto: boolean }) {
  const [n, setN] = useState(0);
  useEffect(() => { const f = () => setN(Math.ceil(innerWidth / 38) + 1); f(); addEventListener("resize", f); return () => removeEventListener("resize", f); }, []);
  if (!n) return null;
  const paso = 38;
  return (
    <div className="absolute inset-x-0 top-[-3px] h-7 overflow-hidden">
      <style>{`@keyframes luz-tw{0%,100%{opacity:1;filter:brightness(1.15)}50%{opacity:.35;filter:brightness(.7)}}`}</style>
      <svg width={n * paso} height="28" className="absolute left-0 top-0">
        <path d={Array.from({ length: n }, (_, i) => `${i ? "" : "M0 2 "}Q${i * paso + paso / 2} 14 ${(i + 1) * paso} 2`).join(" ")} fill="none" stroke="#2b3a2b" strokeWidth="1.5" />
        {Array.from({ length: n }, (_, i) => {
          const c = paleta[i % paleta.length], x = i * paso + paso / 2;
          return (
            <g key={i} style={quieto ? undefined : { animation: `luz-tw ${1.4 + (i % 3) * 0.35}s ease-in-out ${(i % 5) * 0.27}s infinite` }}>
              <rect x={x - 2.5} y="6" width="5" height="4" rx="1" fill="#3a3a3a" />
              <ellipse cx={x} cy="16" rx="4.2" ry="6.5" fill={c} style={{ filter: `drop-shadow(0 0 4px ${c})` }} />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/* ---------- algo que cruza la pantalla (Santa, bruja, Cupido…) ---------- */
function Vuelos({ vuelos, intensidad }: { vuelos: Efecto[]; intensidad: Intensidad }) {
  const [vuelo, setVuelo] = useState<{ k: number; e: Efecto; alto: number; izq: boolean } | null>(null);
  useEffect(() => {
    let k = 0, t: ReturnType<typeof setTimeout>;
    const lanzar = () => {
      const e = vuelos[k % vuelos.length];
      setVuelo({ k: ++k, e, alto: 14 + Math.random() * 26, izq: Math.random() < 0.5 });
      t = setTimeout(lanzar, ((intensidad === "mucha" ? 12 : intensidad === "suave" ? 34 : 20) + Math.random() * 8) * 1000);
    };
    t = setTimeout(lanzar, 2500);
    return () => clearTimeout(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- se reinicia con el key
  return (
    <AnimatePresence>
      {vuelo && (
        <motion.div key={vuelo.k} aria-hidden className="pointer-events-none fixed left-0 z-[19] flex items-center whitespace-nowrap text-[34px] md:text-[44px]"
          style={{ top: `${vuelo.alto}%`, scaleX: vuelo.izq ? -1 : 1 }}
          initial={{ x: vuelo.izq ? "-30vw" : "110vw" }} animate={{ x: vuelo.izq ? "110vw" : "-30vw", y: [0, -18, 8, -14, 0] }}
          transition={{ x: { duration: 9, ease: "linear" }, y: { duration: 9, ease: "easeInOut" } }}
          onAnimationComplete={() => setVuelo(null)}>
          {(vuelo.e.cosas || []).map((c, i) => <span key={i} className={i ? "-ml-1" : ""}>{c}</span>)}
          <motion.span className="ml-1 text-[20px]" animate={{ opacity: [0.2, 1, 0.2] }} transition={{ repeat: Infinity, duration: 0.6 }}>✨</motion.span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------- adornos en las esquinas ---------- */
function Esquinas({ cosas, abajo }: { cosas: string[]; abajo: boolean }) {
  const una = (c: string, lado: "izq" | "der") => (
    <motion.span className={`absolute text-[28px] md:text-[40px] ${abajo ? "top-5" : "top-0"} ${lado === "izq" ? "left-1" : "right-1"}`}
      style={{ transformOrigin: "top center" }}
      initial={{ opacity: 0, y: -20 }} animate={{ opacity: 0.95, y: 0, rotate: lado === "izq" ? [-6, 6, -6] : [6, -6, 6] }}
      transition={{ opacity: { duration: 0.5 }, y: { duration: 0.5 }, rotate: { repeat: Infinity, duration: 4, ease: "easeInOut" } }}>
      {c}
    </motion.span>
  );
  return <>{una(cosas[0], "izq")}{una(cosas[1] || cosas[0], "der")}</>;
}
