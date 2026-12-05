"use client";
import { CalendarCheck, FileText } from "lucide-react";
import { DIAS, POLITICAS_DEFAULT } from "@/lib/politicas";
import { useCatalog } from "./context";

const usePol = () => { const { A } = useCatalog(); return { ...POLITICAS_DEFAULT, ...A.politicas }; };

/** Al final del inicio: tiempos de entrega + link a las políticas */
export function PieTienda() {
  const p = usePol();
  if (!p.activo) return null;
  return (
    <a href="/politicas" className="mb-4 mt-4 flex items-center gap-3 rounded-2xl border border-line bg-card p-4 transition hover:border-ink">
      <span className="grid size-11 shrink-0 place-items-center rounded-full bg-soft"><CalendarCheck size={20} /></span>
      <span className="flex-1">
        <b className="block text-sm">Pedidos todos los {DIAS[p.diaPedidos]} · entrega en {p.diasMin} a {p.diasMax} días hábiles</b>
        <span className="text-[13px] text-muted">Mira tiempos, pagos, envíos, cambios y garantía</span>
      </span>
      <span className="flex items-center gap-1 text-[13px] font-semibold underline underline-offset-4"><FileText size={15} />Políticas</span>
    </a>
  );
}

/** Debajo del botón de pedir en la bolsa */
export function AvisoPoliticas() {
  const p = usePol();
  if (!p.activo) return null;
  return (
    <p className="text-center text-[12.5px] leading-relaxed text-muted">
      📦 Los pedidos se realizan los <b className="text-ink">{DIAS[p.diaPedidos]}</b> y llegan de <b className="text-ink">{p.diasMin} a {p.diasMax} días hábiles</b> después de confirmados.
      <br />Al enviar tu pedido aceptas nuestras <a href="/politicas" target="_blank" className="font-semibold text-ink underline underline-offset-2">políticas y condiciones</a>.
    </p>
  );
}
