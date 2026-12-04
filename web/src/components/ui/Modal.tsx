"use client";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { useEffect, type ReactNode } from "react";

/** Hoja inferior en móvil, ventana centrada en escritorio. Animada. */
export function Modal({ open, onClose, title, children, wide = false, z = 60 }:
  { open: boolean; onClose: () => void; title?: ReactNode; children: ReactNode; wide?: boolean; z?: number }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 flex items-end justify-center md:items-center" style={{ zIndex: z }}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div className="absolute inset-0 bg-black/45 backdrop-blur-[2px]" onClick={onClose} />
          <motion.div role="dialog" aria-modal="true"
            className={`relative grid max-h-[94dvh] w-full gap-3 overflow-y-auto rounded-t-3xl bg-bg px-4 pt-3 pb-[calc(18px+env(safe-area-inset-bottom))] shadow-2xl md:rounded-3xl md:p-5 ${wide ? "md:max-w-xl" : "md:max-w-md"}`}
            initial={{ y: "100%", scale: 1 }} animate={{ y: 0, scale: 1 }} exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 320 }}>
            <div className="mx-auto h-1.5 w-10 rounded-full bg-line md:hidden" />
            {title !== undefined && (
              <div className="flex items-center justify-between">
                <strong className="text-base">{title}</strong>
                <button onClick={onClose} aria-label="Cerrar" className="grid size-10 place-items-center rounded-full hover:bg-soft active:scale-90 transition"><X size={20} /></button>
              </div>
            )}
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Confirmación propia (nada de confirm() del navegador) */
export function ConfirmDialog({ open, title, text, confirmLabel = "Sí, continuar", danger = false, onConfirm, onCancel }:
  { open: boolean; title: string; text?: string; confirmLabel?: string; danger?: boolean; onConfirm: () => void; onCancel: () => void }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[90] grid place-items-center p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onCancel} />
          <motion.div role="alertdialog" className="relative w-full max-w-sm rounded-3xl bg-card p-6 text-center shadow-2xl"
            initial={{ scale: 0.85, y: 20, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
            transition={{ type: "spring", damping: 22, stiffness: 380 }}>
            <motion.div className={`mx-auto mb-3 grid size-14 place-items-center rounded-full text-2xl ${danger ? "bg-red-50" : "bg-soft"}`}
              initial={{ rotate: -20, scale: 0.6 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: "spring", delay: 0.05 }}>
              {danger ? "🗑️" : "❓"}
            </motion.div>
            <h3 className="font-display text-lg font-extrabold uppercase">{title}</h3>
            {text && <p className="mt-1 text-sm text-muted">{text}</p>}
            <div className="mt-5 grid grid-cols-2 gap-2">
              <button onClick={onCancel} className="h-12 rounded-xl border border-line font-semibold active:scale-95 transition">Cancelar</button>
              <button onClick={onConfirm} className={`h-12 rounded-xl font-semibold text-white active:scale-95 transition ${danger ? "bg-sale" : "bg-ink"}`}>{confirmLabel}</button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
