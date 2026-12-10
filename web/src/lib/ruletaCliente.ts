"use client";
import { create } from "zustand";
import type { PremioGanado } from "./ruleta";

// Estado de la ruleta en el navegador: el premio ganado (el servidor guarda el registro real) y si el modal está abierto.
const CLAVE = "ruleta-premio";
const CLAVE_PAR = "ruleta-par";
const leerPar = () => { try { return localStorage.getItem(CLAVE_PAR) || null; } catch { return null; } };
const leer = (): PremioGanado | null => {
  try {
    const p = JSON.parse(localStorage.getItem(CLAVE) || "null") as PremioGanado | null;
    return p && Date.parse(p.vence) > Date.now() ? p : null;
  } catch { return null; }
};

type S = {
  premio: PremioGanado | null;
  /** par de la bolsa al que el cliente le aplica el premio ("id|talla"); null = el más barato */
  par: string | null;
  setPar: (k: string | null) => void;
  /** cuándo puede volver a girar (ms); 0 = ya puede */
  proximo: number;
  abierta: boolean;
  /** ya se consultó al servidor */
  listo: boolean;
  abrir: (v: boolean) => void;
  setPremio: (p: PremioGanado | null) => void;
  setProximo: (t: number) => void;
  /** lee el premio guardado y pregunta al servidor si sigue vigente */
  cargar: () => Promise<void>;
};

export const useRuleta = create<S>()((set, get) => ({
  premio: null,
  par: null,
  setPar: (par) => { try { if (par) localStorage.setItem(CLAVE_PAR, par); else localStorage.removeItem(CLAVE_PAR); } catch {} set({ par }); },
  proximo: 0,
  abierta: false,
  listo: false,
  abrir: (abierta) => set({ abierta }),
  setPremio: (premio) => {
    try { if (premio) localStorage.setItem(CLAVE, JSON.stringify(premio)); else { localStorage.removeItem(CLAVE); localStorage.removeItem(CLAVE_PAR); } } catch {}
    set(premio ? { premio } : { premio, par: null });
  },
  setProximo: (proximo) => set({ proximo }),
  cargar: async () => {
    const guardado = leer();
    set({ premio: guardado, par: guardado ? leerPar() : null });
    try {
      const r = await fetch(`/api/ruleta${guardado ? `?c=${encodeURIComponent(guardado.codigo)}` : ""}`, { cache: "no-store" });
      const j = await r.json();
      if (!r.ok) return;
      // si ya se usó o venció, se quita de la bolsa
      if (guardado && !j.premio) get().setPremio(null);
      set({ proximo: j.proximo || 0 });
    } catch {} finally { set({ listo: true }); }
  },
}));

/** "3 h 20 min", "15 min" */
export function faltaTxt(ms: number) {
  const min = Math.max(1, Math.ceil(ms / 60e3));
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60), d = Math.floor(h / 24);
  if (d >= 1) return `${d} día${d > 1 ? "s" : ""}${h % 24 ? ` ${h % 24} h` : ""}`;
  return `${h} h${min % 60 ? ` ${min % 60} min` : ""}`;
}
