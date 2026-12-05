"use client";
// Pedidos que hizo ESTE navegador (sin registro): número + llave secreta, guardados en el teléfono del cliente.

export type MiPedido = { id: string; t: string; f: number };
export type Mensaje = { de: "tienda" | "cliente"; texto: string; fecha: string };
export type VistaPedido = { id: string; estado: string; fecha: string; total: number; pares: number; mensajes: Mensaje[]; nuevos: number; notificaciones: boolean };

const KEY = "mis-pedidos";

export function misPedidos(): MiPedido[] {
  try { return (JSON.parse(localStorage.getItem(KEY) || "[]") as MiPedido[]).filter((x) => x?.id && x?.t); } catch { return []; }
}
export function guardarMiPedido(id: string, t: string) {
  try {
    const l = [{ id, t, f: Date.now() }, ...misPedidos().filter((x) => x.id !== id)].slice(0, 20);
    localStorage.setItem(KEY, JSON.stringify(l));
  } catch { /* modo privado: no pasa nada */ }
}
export const llaveDe = (id: string) => misPedidos().find((x) => x.id === id)?.t || null;

export async function consultarPedidos(lista = misPedidos()): Promise<VistaPedido[]> {
  if (!lista.length) return [];
  const r = await fetch(`/api/pedidos/chat?p=${lista.map((x) => `${x.id}.${x.t}`).join(",")}`, { cache: "no-store" });
  if (!r.ok) return [];
  return (await r.json()).pedidos || [];
}

// ---------- Notificaciones ----------
export const pushSoportado = () => typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
export const pushPermiso = () => (pushSoportado() ? Notification.permission : "denied");
/** iPhone/iPad solo permite notificaciones si la tienda está agregada a la pantalla de inicio */
export const esIOSsinInstalar = () => typeof navigator !== "undefined" && /iphone|ipad|ipod/i.test(navigator.userAgent) && !(window.matchMedia("(display-mode: standalone)").matches);

function b64(s: string) {
  const pad = "=".repeat((4 - (s.length % 4)) % 4);
  const raw = atob((s + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

/** Pide permiso (si hace falta) y suscribe este navegador a las respuestas del pedido */
export async function activarNotificaciones(id: string, t: string, pedirPermiso = true): Promise<"ok" | "denegado" | "no-soportado"> {
  if (!pushSoportado()) return "no-soportado";
  let perm = Notification.permission;
  if (perm === "default" && pedirPermiso) perm = await Notification.requestPermission();
  if (perm !== "granted") return "denegado";
  try {
    const reg = await navigator.serviceWorker.register("/sw.js");
    await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      const { key } = await (await fetch("/api/push/key")).json();
      sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(key) });
    }
    const r = await fetch(`/api/pedidos/${id}/push`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ t, sub: sub.toJSON() }) });
    return r.ok ? "ok" : "no-soportado";
  } catch { return "no-soportado"; }
}
