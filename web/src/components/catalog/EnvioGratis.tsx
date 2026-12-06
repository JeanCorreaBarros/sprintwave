"use client";
import { motion } from "motion/react";
import { Truck } from "lucide-react";
import { useCatalog } from "./context";

/** Barra de "domicilio gratis desde N pares" en la bolsa */
export function EnvioGratis({ n, todoGratis = false }: { n: number; todoGratis?: boolean }) {
  const { A, uni } = useCatalog();
  const meta = A.envioGratisDesde || 0;
  // todos los productos de la bolsa traen domicilio gratis
  if (todoGratis && n) return (
    <div className="flex items-center gap-2 rounded-xl bg-[#e6f4e6] px-3 py-2.5 text-[13px] font-semibold text-[#1f7a35]">
      <Truck size={17} /><span>🎉 ¡Tu domicilio es <b>GRATIS</b>!</span>
    </div>
  );
  if (!meta || !n) return null;
  const ok = n >= meta, falta = meta - n;
  return (
    <div className={`rounded-xl px-3 py-2.5 text-[13px] ${ok ? "bg-[#e6f4e6] text-[#1f7a35]" : "bg-soft"}`}>
      <div className="flex items-center gap-2 font-semibold">
        <motion.span animate={ok ? { x: [0, 6, 0] } : undefined} transition={{ repeat: Infinity, duration: 1.2 }}><Truck size={17} /></motion.span>
        {ok ? <span>🎉 ¡Tu domicilio es <b>GRATIS</b>!</span> : <span>Agrega <b>{uni(falta)}</b> más y tu domicilio es <b>GRATIS</b></span>}
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-black/10">
        <motion.div className={`h-full rounded-full ${ok ? "bg-[#1fa855]" : "bg-ink"}`} initial={{ width: 0 }} animate={{ width: `${Math.min(100, (n / meta) * 100)}%` }} transition={{ type: "spring", damping: 20 }} />
      </div>
    </div>
  );
}

/** Línea corta para la ficha del producto */
export function EnvioGratisNota({ gratis = false }: { gratis?: boolean }) {
  const { A, catalogo } = useCatalog();
  if (gratis) return <p className="mt-2 flex items-center gap-1.5 text-[12.5px] font-semibold text-[#1f7a35]"><Truck size={15} />Domicilio GRATIS en este producto 🎉</p>;
  if (!A.envioGratisDesde) return null;
  return <p className="mt-2 flex items-center gap-1.5 text-[12.5px] font-semibold text-[#1f7a35]"><Truck size={15} />Domicilio GRATIS llevando {A.envioGratisDesde} {catalogo.tipo === "tenis" ? "pares" : "artículos"} o más</p>;
}
