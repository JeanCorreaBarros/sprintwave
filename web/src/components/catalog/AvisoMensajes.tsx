"use client";
import { AnimatePresence, motion } from "motion/react";
import { MessageCircle, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { consultarPedidos, misPedidos, type VistaPedido } from "@/lib/misPedidos";
import { Modal } from "../ui/Modal";
import { ChatPedido } from "./ChatPedido";

/** Si la tienda respondió a un pedido hecho desde este navegador, aparece un aviso para abrir el chat */
export function AvisoMensajes({ tienda }: { tienda: string }) {
  const [vistas, setVistas] = useState<VistaPedido[]>([]);
  const [abierto, setAbierto] = useState<string | null>(null);
  const [oculto, setOculto] = useState(false);

  const revisar = useCallback(() => { consultarPedidos().then(setVistas).catch(() => {}); }, []);
  useEffect(() => {
    if (!misPedidos().length) return;
    revisar();
    const i = setInterval(() => { if (document.visibilityState === "visible") revisar(); }, 30000);
    const f = () => document.visibilityState === "visible" && revisar();
    document.addEventListener("visibilitychange", f);
    // ?chat=ID abre directo la conversación (link de la notificación)
    const q = new URLSearchParams(location.search).get("chat");
    if (q) setAbierto(q.toUpperCase());
    return () => { clearInterval(i); document.removeEventListener("visibilitychange", f); };
  }, [revisar]);

  const conNuevos = vistas.filter((v) => v.nuevos > 0);
  const total = conNuevos.reduce((a, v) => a + v.nuevos, 0);
  const llave = abierto ? misPedidos().find((x) => x.id === abierto)?.t : null;
  const alActualizar = useCallback((v: VistaPedido) => setVistas((l) => l.map((x) => (x.id === v.id ? v : x))), []);

  return (
    <>
      <AnimatePresence>
        {total > 0 && !oculto && !abierto && (
          <motion.div initial={{ y: -80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -80, opacity: 0 }} transition={{ type: "spring", damping: 22, stiffness: 300 }}
            className="fixed inset-x-3 top-16 z-40 mx-auto max-w-md">
            <div className="flex items-center gap-3 rounded-2xl bg-ink p-3 pr-2 text-white shadow-2xl">
              <motion.span animate={{ rotate: [0, -12, 12, -8, 0] }} transition={{ repeat: Infinity, duration: 1.4, repeatDelay: 2 }}
                className="relative grid size-11 shrink-0 place-items-center rounded-xl bg-wa">
                <MessageCircle size={22} />
                <span className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-sale text-[11px] font-bold">{total}</span>
              </motion.span>
              <button onClick={() => setAbierto(conNuevos[0].id)} className="min-w-0 flex-1 text-left">
                <b className="block text-[14.5px]">{tienda} te respondió</b>
                <span className="block truncate text-[13px] text-white/70">Sobre tu pedido #{conNuevos[0].id} · toca para ver</span>
              </button>
              <button onClick={() => setOculto(true)} aria-label="Cerrar aviso" className="grid size-9 place-items-center rounded-lg text-white/60 hover:bg-white/10"><X size={18} /></button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <Modal open={!!abierto && !!llave} onClose={() => { setAbierto(null); revisar(); }} title={`Tu pedido #${abierto}`} z={70}>
        {abierto && llave && <ChatPedido id={abierto} t={llave} tienda={tienda} alActualizar={alActualizar} />}
      </Modal>
    </>
  );
}
