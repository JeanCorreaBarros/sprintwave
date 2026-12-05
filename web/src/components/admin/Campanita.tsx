"use client";
import { AnimatePresence, motion } from "motion/react";
import { Bell, CheckCheck, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

type Aviso = { id: string; tipo: "pedidos" | "mensajes" | "visitantes" | "precios"; title: string; body: string; url: string; fecha: string; leido: boolean };
const ICONO: Record<Aviso["tipo"], string> = { pedidos: "🛍️", mensajes: "💬", visitantes: "👀", precios: "🏷️" };

function hace(f: string) {
  const s = (Date.now() - new Date(f).getTime()) / 1000;
  if (s < 60) return "ahora";
  if (s < 3600) return `hace ${Math.floor(s / 60)} min`;
  if (s < 86400) return `hace ${Math.floor(s / 3600)} h`;
  return new Date(f).toLocaleDateString("es-CO", { day: "numeric", month: "short" });
}

/** Campanita del panel: todas tus notificaciones (pedidos, mensajes, precios), lleguen o no al celular */
export function Campanita() {
  const router = useRouter();
  const [items, setItems] = useState<Aviso[]>([]);
  const [sinLeer, setSinLeer] = useState(0);
  const [open, setOpen] = useState(false);
  const [sonar, setSonar] = useState(0);
  const prev = useRef<number | null>(null);

  const cargar = useCallback(async () => {
    try {
      const d = await (await fetch("/api/admin/avisos", { cache: "no-store" })).json();
      setItems(d.items || []); setSinLeer(d.sinLeer || 0);
      if (prev.current !== null && d.sinLeer > prev.current) setSonar((x) => x + 1); // llegó algo nuevo: la campana se mueve
      prev.current = d.sinLeer || 0;
    } catch {}
  }, []);
  useEffect(() => {
    cargar();
    const t = setInterval(() => { if (document.visibilityState === "visible") cargar(); }, 30e3);
    const vis = () => document.visibilityState === "visible" && cargar();
    document.addEventListener("visibilitychange", vis);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", vis); };
  }, [cargar]);

  const api = (method: string, body?: unknown) => fetch("/api/admin/avisos", { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const leer = async (a?: Aviso) => {
    setItems((l) => l.map((x) => (!a || x.id === a.id ? { ...x, leido: true } : x)));
    setSinLeer((n) => (a ? (a.leido ? n : n - 1) : 0)); prev.current = a ? Math.max((prev.current || 1) - (a.leido ? 0 : 1), 0) : 0;
    await api("POST", a ? { id: a.id } : {});
  };
  const abrir = (a: Aviso) => { leer(a); setOpen(false); if (a.url) router.push(a.url); };
  const vaciar = async () => { setItems([]); setSinLeer(0); prev.current = 0; await api("DELETE"); };

  return (
    <div className="relative">
      <motion.button key={sonar} onClick={() => { setOpen(!open); if (!open) cargar(); }} aria-label={`Notificaciones${sinLeer ? ` (${sinLeer} sin leer)` : ""}`}
        animate={sonar ? { rotate: [0, -18, 16, -12, 8, -4, 0] } : undefined} transition={{ duration: 0.8 }}
        className="relative grid size-11 place-items-center rounded-full border border-neutral-200 bg-white shadow-sm hover:bg-neutral-50">
        <Bell size={20} />
        {sinLeer > 0 && <span className="absolute -right-1 -top-1 grid min-w-5 place-items-center rounded-full bg-red-500 px-1 text-[11px] font-bold text-white ring-2 ring-white">{sinLeer > 99 ? "99+" : sinLeer}</span>}
      </motion.button>
      <AnimatePresence>
        {open && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
            <motion.div initial={{ opacity: 0, y: -8, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8, scale: 0.97 }}
              className="absolute right-0 top-13 z-50 flex max-h-[70vh] w-[min(380px,calc(100vw-24px))] origin-top-right flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-2xl">
              <div className="flex items-center justify-between border-b border-neutral-100 px-4 py-3">
                <b>Notificaciones</b>
                <div className="flex items-center gap-1">
                  {sinLeer > 0 && <button onClick={() => leer()} className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"><CheckCheck size={14} />Leer todo</button>}
                  {items.length > 0 && <button onClick={vaciar} title="Borrar todas" className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-red-600"><Trash2 size={15} /></button>}
                  <button onClick={() => setOpen(false)} aria-label="Cerrar" className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100"><X size={16} /></button>
                </div>
              </div>
              <div className="overflow-y-auto">
                {!items.length && <p className="px-4 py-10 text-center text-sm text-neutral-500">Sin notificaciones todavía 🔕<br /><small>Aquí verás pedidos, mensajes y cambios de precio.</small></p>}
                {items.map((a) => (
                  <button key={a.id} onClick={() => abrir(a)}
                    className={`flex w-full gap-3 border-b border-neutral-100 px-4 py-3 text-left hover:bg-neutral-50 ${a.leido ? "opacity-60" : "bg-emerald-50/40"}`}>
                    <span className="text-xl leading-none">{ICONO[a.tipo] || "🔔"}</span>
                    <span className="min-w-0 flex-1">
                      <b className="block text-[13.5px] leading-snug">{a.title}</b>
                      {a.body && <span className="line-clamp-2 block text-[12.5px] text-neutral-500">{a.body}</span>}
                      <small className="text-[11px] text-neutral-400">{hace(a.fecha)}</small>
                    </span>
                    {!a.leido && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-emerald-500" />}
                  </button>
                ))}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
