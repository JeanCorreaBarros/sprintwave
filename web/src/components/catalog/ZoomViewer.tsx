"use client";
import { AnimatePresence, animate, motion, useMotionValue } from "motion/react";
import { ChevronLeft, ChevronRight, Minus, Plus, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const MAX = 5;
/** Foto HD para el zoom (la descarga el escáner como <foto>-z.webp); si no existe, usa la normal */
export const hd = (src: string) => (src.startsWith("/media/img/") ? src.replace(/\.webp$/, "-z.webp") : src);

/**
 * Visor a pantalla completa con súper zoom: pellizcar o rueda del mouse (hasta 5x),
 * doble toque para acercar donde tocaste, arrastrar para recorrer la foto y deslizar para cambiar de foto.
 */
export function ZoomViewer({ fotos, inicio, alt, onClose }: { fotos: string[]; inicio: number; alt: string; onClose: (i: number) => void }) {
  const [i, setI] = useState(inicio);
  const [zoomed, setZoomed] = useState(false);
  const [fallo, setFallo] = useState<Record<string, boolean>>({});
  const box = useRef<HTMLDivElement>(null);
  const s = useMotionValue(1), x = useMotionValue(0), y = useMotionValue(0);
  const ptrs = useRef(new Map<number, { x: number; y: number }>());
  const gesto = useRef<{ dist: number; s: number; cx: number; cy: number; x: number; y: number; px: number; py: number; moved: boolean; t: number } | null>(null);
  const lastTap = useRef(0);
  const n = fotos.length;

  const limites = (sc: number) => {
    const r = box.current!.getBoundingClientRect();
    return { mx: (r.width * (sc - 1)) / 2, my: (r.height * (sc - 1)) / 2 };
  };
  const clamp = (v: number, m: number) => Math.max(-m, Math.min(m, v));
  /** Zoom a `sc` manteniendo fijo el punto (px,py) de la pantalla */
  const zoomA = (sc: number, px: number, py: number, suave = true) => {
    sc = Math.max(1, Math.min(MAX, sc));
    const r = box.current!.getBoundingClientRect();
    const ox = px - (r.left + r.width / 2), oy = py - (r.top + r.height / 2);
    const k = sc / s.get();
    const { mx, my } = limites(sc);
    const nx = clamp(ox - (ox - x.get()) * k, mx), ny = clamp(oy - (oy - y.get()) * k, my);
    if (suave) { animate(s, sc, { duration: 0.3 }); animate(x, nx, { duration: 0.3 }); animate(y, ny, { duration: 0.3 }); }
    else { s.set(sc); x.set(nx); y.set(ny); }
    setZoomed(sc > 1.01);
  };
  const reset = () => { animate(s, 1, { duration: 0.25 }); animate(x, 0, { duration: 0.25 }); animate(y, 0, { duration: 0.25 }); setZoomed(false); };
  const ir = (d: number) => { if (n < 2) return; reset(); setI((v) => (v + d + n) % n); };
  const centro = () => { const r = box.current!.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] as const; };

  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(i); if (e.key === "ArrowRight") ir(1); if (e.key === "ArrowLeft") ir(-1); };
    addEventListener("keydown", k);
    const el = box.current!;
    const wheel = (e: WheelEvent) => { e.preventDefault(); zoomA(s.get() * Math.exp(-e.deltaY * 0.0022), e.clientX, e.clientY, false); };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => { removeEventListener("keydown", k); el.removeEventListener("wheel", wheel); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i]);

  const down = (e: React.PointerEvent) => {
    (e.target as Element).setPointerCapture?.(e.pointerId);
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const ps = [...ptrs.current.values()];
    const cx = ps.reduce((a, p) => a + p.x, 0) / ps.length, cy = ps.reduce((a, p) => a + p.y, 0) / ps.length;
    gesto.current = { dist: ps.length > 1 ? Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y) : 0, s: s.get(), cx, cy, x: x.get(), y: y.get(), px: e.clientX, py: e.clientY, moved: false, t: Date.now() };
  };
  const move = (e: React.PointerEvent) => {
    if (!ptrs.current.has(e.pointerId) || !gesto.current) return;
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gesto.current, ps = [...ptrs.current.values()];
    if (ps.length > 1 && g.dist) {
      // pellizco
      const d = Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y);
      const cx = (ps[0].x + ps[1].x) / 2, cy = (ps[0].y + ps[1].y) / 2;
      s.set(g.s); x.set(g.x); y.set(g.y);
      zoomA(g.s * (d / g.dist), g.cx, g.cy, false);
      x.set(x.get() + cx - g.cx); y.set(y.get() + cy - g.cy);
      g.moved = true;
      return;
    }
    const dx = e.clientX - g.px, dy = e.clientY - g.py;
    if (Math.abs(dx) + Math.abs(dy) > 6) g.moved = true;
    if (s.get() > 1.01) { const { mx, my } = limites(s.get()); x.set(clamp(g.x + dx, mx)); y.set(clamp(g.y + dy, my)); }
    else x.set(dx * 0.6);
  };
  const up = (e: React.PointerEvent) => {
    const g = gesto.current;
    ptrs.current.delete(e.pointerId);
    if (ptrs.current.size) { const p = [...ptrs.current.values()][0]; gesto.current = { ...g!, dist: 0, s: s.get(), x: x.get(), y: y.get(), px: p.x, py: p.y }; return; }
    gesto.current = null;
    if (!g) return;
    if (s.get() <= 1.01) {
      const dx = e.clientX - g.px;
      if (Math.abs(dx) > 70 && n > 1) { ir(dx < 0 ? 1 : -1); return; }
      animate(x, 0, { duration: 0.2 });
    }
    if (!g.moved && Date.now() - g.t < 300) {
      if (Date.now() - lastTap.current < 300) { lastTap.current = 0; if (s.get() > 1.01) reset(); else zoomA(3, e.clientX, e.clientY); }
      else lastTap.current = Date.now();
    }
  };

  const src = fotos[i];
  return createPortal(
    <motion.div className="fixed inset-0 z-[120] flex flex-col bg-black text-white" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="flex items-center justify-between p-3">
        <span className="rounded-full bg-white/10 px-3 py-1 text-sm font-semibold">{n > 1 ? `${i + 1} / ${n}` : alt}</span>
        <div className="flex gap-2">
          <button aria-label="Alejar" onClick={() => { const [cx, cy] = centro(); zoomA(s.get() / 1.6, cx, cy); }} className="grid size-11 place-items-center rounded-full bg-white/10 hover:bg-white/20"><Minus size={20} /></button>
          <button aria-label="Acercar" onClick={() => { const [cx, cy] = centro(); zoomA(s.get() * 1.6, cx, cy); }} className="grid size-11 place-items-center rounded-full bg-white/10 hover:bg-white/20"><Plus size={20} /></button>
          <button aria-label="Cerrar" onClick={() => onClose(i)} className="grid size-11 place-items-center rounded-full bg-white text-neutral-900"><X size={20} /></button>
        </div>
      </div>

      <div ref={box} className="relative flex-1 touch-none select-none overflow-hidden" style={{ cursor: zoomed ? "grab" : "zoom-in" }}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <motion.div className="pointer-events-none absolute inset-0" style={{ x, y, scale: s }}>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.img key={src} src={fallo[src] ? src : hd(src)} alt={alt} draggable={false}
              onError={() => setFallo((f) => ({ ...f, [src]: true }))}
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}
              className="absolute inset-0 size-full object-contain" />
          </AnimatePresence>
        </motion.div>
        {n > 1 && !zoomed && (
          <>
            <button aria-label="Anterior" onPointerDown={(e) => e.stopPropagation()} onClick={() => ir(-1)} className="absolute left-3 top-1/2 hidden size-12 -translate-y-1/2 place-items-center rounded-full bg-white/15 hover:bg-white/25 md:grid"><ChevronLeft /></button>
            <button aria-label="Siguiente" onPointerDown={(e) => e.stopPropagation()} onClick={() => ir(1)} className="absolute right-3 top-1/2 hidden size-12 -translate-y-1/2 place-items-center rounded-full bg-white/15 hover:bg-white/25 md:grid"><ChevronRight /></button>
          </>
        )}
      </div>

      <AnimatePresence>
        {!zoomed && (
          <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 0.7, y: 0 }} exit={{ opacity: 0 }} className="pb-6 pt-3 text-center text-sm">
            Pellizca, usa la rueda del mouse o toca dos veces para acercar
          </motion.p>
        )}
      </AnimatePresence>
    </motion.div>,
    document.body,
  );
}
