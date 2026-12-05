"use client";
import { AnimatePresence, motion } from "motion/react";
import { Bell, BellRing, Loader2, Send } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { activarNotificaciones, esIOSsinInstalar, pushPermiso, pushSoportado, type VistaPedido } from "@/lib/misPedidos";

const hora = (f: string) => new Date(f).toLocaleString("es-CO", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

/** Conversación del cliente con la tienda sobre un pedido (sin registro: usa la llave guardada en su navegador) */
export function ChatPedido({ id, t, tienda, alActualizar }: { id: string; t: string; tienda: string; alActualizar?: (v: VistaPedido) => void }) {
  const [v, setV] = useState<VistaPedido | null>(null);
  const [txt, setTxt] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const [notif, setNotif] = useState<"activa" | "ofrecer" | "bloqueada" | "ios" | "no">("no");
  const fin = useRef<HTMLDivElement>(null);

  const recibir = useCallback((x: VistaPedido) => { setV(x); alActualizar?.(x); }, [alActualizar]);
  const cargar = useCallback(async (marcar = false) => {
    const r = await fetch(`/api/pedidos/${id}/chat`, { method: marcar ? "PATCH" : "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ t }) });
    if (r.ok) recibir(await r.json());
  }, [id, t, recibir]);

  // Al abrir: marca como leído y revisa cada 15 s mientras esté abierto
  useEffect(() => {
    cargar(true);
    const i = setInterval(() => { if (document.visibilityState === "visible") cargar(true); }, 15000);
    return () => clearInterval(i);
  }, [cargar]);
  useEffect(() => { fin.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, [v?.mensajes.length]);
  useEffect(() => {
    if (!v) return;
    if (v.notificaciones && pushPermiso() === "granted") setNotif("activa");
    else if (esIOSsinInstalar()) setNotif("ios");
    else if (!pushSoportado()) setNotif("no");
    else if (pushPermiso() === "denied") setNotif("bloqueada");
    else setNotif("ofrecer");
  }, [v]);

  const enviar = async () => {
    const texto = txt.trim(); if (!texto || enviando) return;
    setEnviando(true); setError("");
    const r = await fetch(`/api/pedidos/${id}/chat`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ t, texto }) });
    const j = await r.json().catch(() => ({}));
    if (r.ok) { recibir(j); setTxt(""); } else setError(j.error || "No se pudo enviar");
    setEnviando(false);
  };
  const activar = async () => {
    const r = await activarNotificaciones(id, t);
    setNotif(r === "ok" ? "activa" : r === "denegado" ? "bloqueada" : "no");
  };

  const mensajes = v?.mensajes || [];
  return (
    <div className="grid gap-3">
      <div className="grid max-h-[50vh] min-h-[140px] content-start gap-2 overflow-y-auto rounded-2xl bg-bg p-3">
        {!v && <div className="grid place-items-center py-8 text-muted"><Loader2 className="animate-spin" /></div>}
        {v && !mensajes.length && (
          <p className="py-6 text-center text-sm text-muted">Aún no hay mensajes. Si tienes una pregunta sobre tu pedido, escríbela aquí y {tienda} te responderá.</p>
        )}
        <AnimatePresence initial={false}>
          {mensajes.map((m, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 8, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }}
              className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-[14.5px] leading-snug ${m.de === "cliente" ? "justify-self-end rounded-br-md bg-ink text-white" : "justify-self-start rounded-bl-md border border-line bg-card"}`}>
              {m.de === "tienda" && <b className="mb-0.5 block text-[11px] uppercase tracking-wider text-muted">{tienda}</b>}
              <p className="whitespace-pre-wrap break-words">{m.texto}</p>
              <small className={`mt-0.5 block text-[10.5px] ${m.de === "cliente" ? "text-white/60" : "text-muted"}`}>{hora(m.fecha)}</small>
            </motion.div>
          ))}
        </AnimatePresence>
        <div ref={fin} />
      </div>

      <div className="flex items-end gap-2">
        <textarea rows={1} value={txt} onChange={(e) => setTxt(e.target.value)} maxLength={600} placeholder="Escribe tu mensaje…"
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); enviar(); } }}
          className="max-h-32 min-h-[46px] flex-1 resize-none rounded-xl border border-line bg-card px-3 py-3 text-[15px] outline-none focus:border-ink" />
        <motion.button whileTap={{ scale: 0.9 }} onClick={enviar} disabled={!txt.trim() || enviando} aria-label="Enviar"
          className="grid size-[46px] shrink-0 place-items-center rounded-xl bg-ink text-white disabled:opacity-40">
          {enviando ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
        </motion.button>
      </div>
      {error && <p className="text-sm text-sale">{error}</p>}

      {notif === "ofrecer" && (
        <button onClick={activar} className="flex items-center justify-center gap-2 rounded-xl border-[1.5px] border-ink py-2.5 text-sm font-semibold">
          <Bell size={16} />Avísame cuando me respondan
        </button>
      )}
      {notif === "activa" && <p className="flex items-center justify-center gap-1.5 text-xs font-semibold text-wa"><BellRing size={14} />Te avisaremos en este dispositivo cuando te respondan</p>}
      {notif === "bloqueada" && <p className="text-center text-xs text-muted">Las notificaciones están bloqueadas en tu navegador. Puedes volver a esta página para ver las respuestas.</p>}
      {notif === "ios" && <p className="text-center text-xs text-muted">En iPhone: toca <b>Compartir → Agregar a inicio</b> para recibir avisos cuando te respondan.</p>}
    </div>
  );
}
