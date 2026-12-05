"use client";
import { useEffect, useState } from "react";

/**
 * Orden "Para ti": cada vez que el cliente entra a la tienda los productos salen en otro orden,
 * pero mientras navega (abre un producto y vuelve) el orden se mantiene para que no pierda su lugar.
 */
let semillaVisita = 0;

/** 0 en el servidor y en el primer render (para que coincida el HTML); luego la semilla de esta visita */
export function useSemillaVisita() {
  const [s, setS] = useState(0);
  useEffect(() => {
    if (!semillaVisita) semillaVisita = 1 + Math.floor(Math.random() * 2 ** 31);
    setS(semillaVisita);
  }, []);
  return s;
}

/** número pseudoaleatorio repetible (mulberry32) */
function azar(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Mezcla la lista con la semilla y evita, cuando se puede, que salgan seguidos
 * productos de la misma marca (así no quedan 4 parecidos adelante).
 */
export function mezclar<T extends { marca?: string }>(lista: T[], seed: number): T[] {
  if (!seed || lista.length < 3) return lista;
  const r = azar(seed);
  const l = [...lista];
  for (let i = l.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [l[i], l[j]] = [l[j], l[i]];
  }
  // separar repetidos: si el siguiente es de la misma marca, se trae uno distinto de más adelante
  for (let i = 1; i < l.length; i++) {
    if ((l[i].marca || "") !== (l[i - 1].marca || "")) continue;
    for (let k = i + 1; k < Math.min(l.length, i + 40); k++) {
      if ((l[k].marca || "") !== (l[i - 1].marca || "")) { [l[i], l[k]] = [l[k], l[i]]; break; }
    }
  }
  return l;
}
