"use client";
import { useEffect, useLayoutEffect, useRef } from "react";
import { leerActividad, limpiarActividad } from "./actividad";
import { useCart } from "@/lib/cart";

const NOMBRES: Record<string, string> = { home: "Inicio", shop: "Tienda", sizes: "Guía de tallas", bag: "Pedido" };

/** Avisa al servidor que hay alguien viendo el catálogo (para "En vivo" del panel) */
export function useLatido(view: string, producto: string | null, nombreDe?: (id: string) => string | undefined) {
  const items = useCart((s) => s.items);
  const pares = items.reduce((a, i) => a + i.qty, 0);
  // lo que tiene en la bolsa (nombre, talla y cantidad) para verlo en "En vivo"
  const bolsa = items.slice(0, 12).map((i) => ({ n: (nombreDe?.(i.id) || i.id).slice(0, 50), t: i.talla.slice(0, 10), q: i.qty }));
  const firma = JSON.stringify(bolsa);
  const est = useRef({ view, producto, pares, bolsa });
  est.current = { view, producto, pares, bolsa };
  const sid = useRef("");

  const enviar = (extra: Record<string, unknown> = {}) => {
    // la vista previa del panel (iframe) no cuenta como visitante
    if (!sid.current || window.parent !== window) return;
    const body = JSON.stringify({ sid: sid.current, pagina: NOMBRES[est.current.view] || est.current.view, producto: est.current.producto, carrito: est.current.pares, bolsa: est.current.bolsa, actividad: leerActividad(), ...extra });
    if (extra.salir && navigator.sendBeacon) navigator.sendBeacon("/api/v", new Blob([body], { type: "application/json" }));
    else fetch("/api/v", { method: "POST", body, keepalive: true }).catch(() => {});
  };

  useEffect(() => {
    try {
      sid.current = localStorage.getItem("v-sid") || "";
      if (!sid.current) { sid.current = crypto.randomUUID().replace(/-/g, "").slice(0, 20); localStorage.setItem("v-sid", sid.current); }
    } catch { sid.current = Math.random().toString(36).slice(2, 14); }
    enviar({ ref: document.referrer, nueva: true });
    const t = setInterval(() => { if (document.visibilityState === "visible") enviar(); }, 25_000);
    const vis = () => (document.visibilityState === "visible" ? enviar() : enviar({ salir: true }));
    const act = () => enviar();
    window.addEventListener("actividad", act);
    document.addEventListener("visibilitychange", vis);
    window.addEventListener("pagehide", vis);
    return () => { clearInterval(t); window.removeEventListener("actividad", act); document.removeEventListener("visibilitychange", vis); window.removeEventListener("pagehide", vis); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // antes que los efectos de la nueva vista: borra la actividad anterior
  useLayoutEffect(() => { limpiarActividad(); }, [view, producto]);
  // cambio de página o producto → latido inmediato
  useEffect(() => { enviar(); }, [view, producto, pares, firma]); // eslint-disable-line react-hooks/exhaustive-deps
}
