"use client";
import { Bell, BellOff, BellRing, Loader2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Modal } from "../ui/Modal";
import { esIOSsinInstalar, pushSoportado } from "@/lib/misPedidos";

type Prefs = { pedidos: boolean; mensajes: boolean; visitantes: boolean; precios: boolean };
const TIPOS: [keyof Prefs, string, string][] = [
  ["pedidos", "🛍️ Pedidos nuevos", "Cuando un cliente crea un pedido"],
  ["mensajes", "💬 Mensajes de clientes", "Cuando un cliente te escribe en su pedido"],
  ["visitantes", "👀 Visitantes", "Cuando alguien entra a tu tienda (máx. 1 aviso cada 2 min)"],
  ["precios", "🏷️ Cambios de precio", "Cuando la tienda quita o pone promos, o cambia precios"],
];

function b64(s: string) {
  const raw = atob((s + "=".repeat((4 - (s.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}
async function suscripcion(crear: boolean) {
  const reg = await navigator.serviceWorker.register("/sw.js");
  await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub && crear) {
    const { key } = await (await fetch("/api/push/key")).json();
    sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(key) });
  }
  return sub;
}
const post = (body: unknown, method = "POST") => fetch("/api/admin/push", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then((r) => r.json());

/** Prueba completa: primero que esta PC/celular deje mostrar avisos, luego que el servidor pueda enviarlos */
async function probar(): Promise<{ ok: boolean; texto: string }> {
  try {
    const reg = await navigator.serviceWorker.register("/sw.js");
    await navigator.serviceWorker.ready;
    await reg.showNotification("🔔 Prueba local", { body: "Si ves esto, tu navegador sí puede mostrar avisos.", tag: "prueba-local" });
  } catch { return { ok: false, texto: "Tu navegador no dejó mostrar el aviso. Revisa el permiso de notificaciones de este sitio." }; }
  const r = await post({ prueba: true }).catch(() => null);
  if (!r) return { ok: false, texto: "No se pudo contactar al servidor." };
  if (!r.destinos) return { ok: false, texto: "Este dispositivo no está registrado en el servidor. Toca \"Desactivar aquí\" y vuelve a activarlas." };
  if (!r.enviados) return { ok: false, texto: `El servidor no pudo enviar el aviso: ${(r.errores || []).join(" · ") || "error desconocido"}` };
  return { ok: true, texto: `Enviado a ${r.enviados} dispositivo${r.enviados === 1 ? "" : "s"}. Deben salirte 2 avisos: "Prueba local" y "Notificación de prueba".` };
}

/** Botón del panel para recibir notificaciones push de pedidos, mensajes y visitantes */
export function AvisosAdmin({ compacto = false }: { compacto?: boolean }) {
  const [open, setOpen] = useState(false);
  const [prefs, setPrefs] = useState<Prefs | null>(null);
  const [estado, setEstado] = useState<"cargando" | "listo" | "no" | "ios" | "bloqueado">("cargando");
  const [ocupado, setOcupado] = useState(false);
  const [msg, setMsg] = useState("");
  const [malo, setMalo] = useState(false);
  const prueba = async () => { setOcupado(true); const r = await probar(); setMalo(!r.ok); setMsg(r.texto); setOcupado(false); };

  const revisar = useCallback(async () => {
    if (esIOSsinInstalar()) return setEstado("ios");
    if (!pushSoportado()) return setEstado("no");
    if (Notification.permission === "denied") return setEstado("bloqueado");
    try {
      const sub = Notification.permission === "granted" ? await suscripcion(false) : null;
      setPrefs(sub ? (await (await fetch(`/api/admin/push?endpoint=${encodeURIComponent(sub.endpoint)}`)).json()).prefs : null);
    } catch { setPrefs(null); }
    setEstado("listo");
  }, []);
  useEffect(() => { revisar(); }, [revisar]);

  const activar = async () => {
    setOcupado(true); setMsg("");
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") { setEstado(perm === "denied" ? "bloqueado" : "listo"); return; }
      const sub = await suscripcion(true);
      const r = await post({ sub: sub!.toJSON() });
      setPrefs(r.prefs); const t = await probar(); setMalo(!t.ok); setMsg(t.texto);
    } catch { setMsg("No se pudo activar en este navegador."); }
    finally { setOcupado(false); }
  };
  const cambiar = async (k: keyof Prefs) => {
    if (!prefs) return;
    const nuevo = { ...prefs, [k]: !(prefs[k] ?? true) }; setPrefs(nuevo);
    const sub = await suscripcion(false);
    if (sub) await post({ sub: sub.toJSON(), prefs: nuevo });
  };
  const desactivar = async () => {
    setOcupado(true);
    const sub = await suscripcion(false).catch(() => null);
    if (sub) await post({ endpoint: sub.endpoint }, "DELETE");
    setPrefs(null); setOcupado(false); setMsg("Desactivadas en este dispositivo.");
  };

  const activo = !!prefs;
  const Icono = activo ? BellRing : estado === "bloqueado" ? BellOff : Bell;
  return (
    <>
      <button onClick={() => setOpen(true)}
        className={compacto
          ? `relative flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-[13.5px] font-medium ${activo ? "text-emerald-400" : "text-neutral-400 hover:text-white"}`
          : `flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold ${activo ? "bg-emerald-500/15 text-emerald-300" : "bg-white/10 hover:bg-white/15"}`}>
        <Icono size={compacto ? 18 : 15} />{compacto ? "Avisos" : activo ? "Notificaciones activas" : "Activar notificaciones"}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Notificaciones en este dispositivo">
        <div className="grid gap-4 text-neutral-900">
          <p className="text-sm text-neutral-600">Recibe un aviso en tu celular o PC aunque no tengas el panel abierto. Actívalo en cada dispositivo donde quieras recibirlos.</p>
          {estado === "cargando" && <Loader2 className="mx-auto animate-spin" />}
          {estado === "no" && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">Este navegador no permite notificaciones. Prueba con Chrome, Edge o Firefox.</p>}
          {estado === "ios" && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">En iPhone primero toca <b>Compartir → Agregar a inicio</b>, abre el panel desde ese ícono y vuelve aquí.</p>}
          {estado === "bloqueado" && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">Bloqueaste las notificaciones para este sitio. Tócalas en el candado 🔒 junto a la dirección → Notificaciones → Permitir, y recarga.</p>}
          {estado === "listo" && !activo && (
            <button onClick={activar} disabled={ocupado} className="flex h-12 items-center justify-center gap-2 rounded-xl bg-neutral-900 font-semibold text-white disabled:opacity-50">
              {ocupado ? <Loader2 size={18} className="animate-spin" /> : <BellRing size={18} />}Activar notificaciones
            </button>
          )}
          {activo && (
            <div className="grid gap-2">
              {TIPOS.map(([k, t, d]) => (
                <label key={k} className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-neutral-200 p-3">
                  <span><b className="block text-sm">{t}</b><small className="text-neutral-500">{d}</small></span>
                  <input type="checkbox" checked={prefs![k] ?? true} onChange={() => cambiar(k)} className="size-5 accent-emerald-600" />
                </label>
              ))}
              <div className="flex flex-wrap gap-2 pt-1">
                <button onClick={prueba} disabled={ocupado} className="rounded-xl border border-neutral-200 px-4 py-2 text-sm font-semibold hover:bg-neutral-50">Enviar prueba</button>
                <button onClick={desactivar} disabled={ocupado} className="rounded-xl px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50">Desactivar aquí</button>
              </div>
            </div>
          )}
          {msg && <p className={`text-sm font-semibold ${malo ? "text-red-600" : "text-emerald-700"}`}>{msg}</p>}
          {activo && (
            <details className="rounded-xl bg-neutral-50 p-3 text-[12.5px] text-neutral-600">
              <summary className="cursor-pointer font-semibold text-neutral-800">¿No te sale ningún aviso en la PC?</summary>
              <ul className="mt-2 grid list-disc gap-1 pl-4">
                <li><b>Windows:</b> Configuración → Sistema → Notificaciones → activa <b>Google Chrome</b> (o Edge).</li>
                <li>Apaga <b>No molestar / Asistente de concentración</b> en Windows: esconde los avisos.</li>
                <li>En Chrome: candado 🔒 junto a la dirección → <b>Notificaciones: Permitir</b>.</li>
                <li>Chrome debe estar abierto (puede estar minimizado) para recibir avisos en la PC.</li>
                <li>Aunque no lleguen, todos quedan guardados en la <b>campanita 🔔</b> de arriba del panel.</li>
              </ul>
            </details>
          )}
        </div>
      </Modal>
    </>
  );
}
