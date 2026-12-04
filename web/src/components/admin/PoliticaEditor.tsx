"use client";
import type { PoliticaPromo } from "@/lib/pricing";
import { Segmented } from "./ui";

export function PoliticaEditor({ value, onChange, compact = false }: { value: PoliticaPromo; onChange: (p: PoliticaPromo) => void; compact?: boolean }) {
  const v = "valor" in value ? value.valor : 50;
  return (
    <div className="grid gap-3">
      <Segmented id={compact ? "pol-c" : "pol"} value={value.modo} onChange={(m) => onChange(m === "reducir" || m === "propio" ? { modo: m, valor: v } : { modo: m })}
        options={[["mantener", "Mantener"], ["quitar", "Quitar"], ["reducir", "Reducir"], ["propio", "Mi propio %"]]} />
      <p className="text-[12.5px] text-neutral-500">
        {value.modo === "mantener" && "Tu cliente recibe el mismo descuento que trae la tienda."}
        {value.modo === "quitar" && "Vendes a precio lleno: el cliente no ve descuento y tú ganas el descuento de la tienda."}
        {value.modo === "reducir" && `Le pasas al cliente solo el ${v}% del descuento de la tienda; el resto queda para ti.`}
        {value.modo === "propio" && `Le das tu propio ${v}% de descuento sobre el precio lleno (también a productos sin promo).`}
      </p>
      {(value.modo === "reducir" || value.modo === "propio") && (
        <div className="flex items-center gap-3">
          <input type="range" min={0} max={value.modo === "reducir" ? 100 : 60} step={5} value={v}
            onChange={(e) => onChange({ modo: value.modo, valor: +e.target.value })} className="flex-1 accent-neutral-900" />
          <b className="w-14 text-right">{v}%</b>
        </div>
      )}
    </div>
  );
}

