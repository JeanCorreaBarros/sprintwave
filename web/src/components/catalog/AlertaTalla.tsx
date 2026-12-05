"use client";
import { AnimatePresence, motion } from "motion/react";
import { AlertTriangle, Check } from "lucide-react";
import { useState } from "react";
import { useCart } from "@/lib/cart";
import { cmTxt } from "@/lib/format";
import type { Producto } from "@/lib/types";
import { Modal } from "../ui/Modal";
import { useCatalog } from "./context";
import { ComoMedir, ejemploTabla } from "./ComoMedir";
import { MedidorTalla } from "./views";

type Linea = { i: number; p: Producto; talla: string; qty: number };

/** Antes de enviar el pedido: muestra cómo medirse y compara su medida con las tallas que eligió */
export function AlertaTalla({ open, lineas, onClose, onConfirmar }: { open: boolean; lineas: Linea[]; onClose: () => void; onConfirmar: () => void }) {
  const { A, CM, go, toast } = useCatalog();
  const { setQty, add, setMiTalla } = useCart();
  const [sug, setSug] = useState<string | null>(null);
  const [verComo, setVerComo] = useState(false);
  const g = A.guiaTalla, ej = ejemploTabla(A.tablaTallas);

  const cambiar = (l: Linea) => {
    if (!sug) return;
    setQty(l.i, 0);
    for (let k = 0; k < l.qty; k++) add(l.p.id, sug);
    toast(`Cambiado a talla ${sug} ✔`);
  };

  return (
    <Modal open={open} onClose={onClose} wide title={<span className="flex items-center gap-2"><span className="text-xl">📏</span>¿Seguro de tu talla?</span>}>
      <p className="-mt-1 text-[14px] text-muted">{g.alertaTexto}</p>

      <div className="grid gap-2">
        {lineas.map((l) => {
          const distinta = sug && l.talla !== sug;
          const hay = sug && l.p.tallas.some((t) => t.talla === sug && t.stock > 0);
          return (
            <motion.div key={`${l.p.id}-${l.talla}`} layout className={`flex items-center gap-3 rounded-2xl border p-2.5 ${distinta ? "border-amber-400 bg-amber-50" : "border-line bg-card"}`}>
              {l.p.imagenes[0] && <img src={l.p.imagenes[0]} alt="" className="size-12 rounded-xl object-cover" />}
              <div className="min-w-0 flex-1">
                <b className="block truncate text-[13.5px]">{l.p.nombre}</b>
                <span className="text-[12.5px] text-muted">Talla <b className="text-ink">{l.talla}</b>{CM[l.talla] ? ` · plantilla ${cmTxt(CM[l.talla])}` : ""}</span>
                {distinta && (
                  <span className="mt-0.5 flex items-center gap-1 text-[12px] font-semibold text-amber-700"><AlertTriangle size={13} />Tu medida sugiere talla {sug}{hay ? "" : " (no hay en esta referencia)"}</span>
                )}
              </div>
              {distinta && hay && <button onClick={() => cambiar(l)} className="flex-none rounded-xl bg-ink px-3 py-2 text-[12.5px] font-bold text-white active:scale-95">Cambiar a {sug}</button>}
              {sug && !distinta && <Check size={20} className="flex-none text-emerald-600" />}
            </motion.div>
          );
        })}
      </div>

      <div className="rounded-2xl border border-line bg-card p-3.5">
        <b className="mb-2 block text-[13.5px]">¿Ya mediste tu pie? Escribe los cm y lo comparamos:</b>
        <MedidorTalla accion="Comparar con mi pedido" onElegir={(t) => { setSug(t); setMiTalla(t); }} />
        <button onClick={() => setVerComo(!verComo)} className="mt-2.5 text-[13px] font-semibold underline underline-offset-4">
          {verComo ? "Ocultar cómo medirme" : "¿Cómo me mido? Ver animación"}
        </button>
        <AnimatePresence>
          {verComo && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <ComoMedir pasos={g.pasos} cm={ej.cm} talla={ej.talla} className="mx-auto mt-3 max-w-sm" />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
        <button onClick={onConfirmar} className="h-13 rounded-2xl bg-ink font-bold text-white active:scale-[.98] transition">Sí, mis tallas están bien · Enviar</button>
        <button onClick={() => { onClose(); go("sizes"); }} className="h-13 rounded-2xl border border-line px-4 font-semibold active:scale-[.98] transition">Ver guía de tallas</button>
      </div>
    </Modal>
  );
}
