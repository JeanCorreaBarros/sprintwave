"use client";
import { AnimatePresence, motion } from "motion/react";
import { Plus, X } from "lucide-react";
import { useState } from "react";

/** Lista editable de etiquetas (categorías, tallas…). Enter o coma para agregar. */
export function Etiquetas({ value, onChange, placeholder, sugeridas = [] }: { value: string[]; onChange: (v: string[]) => void; placeholder?: string; sugeridas?: string[] }) {
  const [txt, setTxt] = useState("");
  const agregar = (t = txt) => {
    const nuevas = t.split(",").map((x) => x.trim()).filter((x) => x && !value.some((v) => v.toLowerCase() === x.toLowerCase()));
    if (nuevas.length) onChange([...value, ...nuevas]);
    setTxt("");
  };
  const faltan = sugeridas.filter((s) => !value.includes(s));
  return (
    <div className="grid gap-2">
      <div className="flex min-h-[46px] flex-wrap items-center gap-1.5 rounded-xl border border-neutral-200 bg-white p-1.5 focus-within:border-neutral-900">
        <AnimatePresence initial={false}>
          {value.map((v, i) => (
            <motion.span key={v} layout initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }}
              className="flex items-center gap-1 rounded-lg bg-neutral-900 py-1 pl-2.5 pr-1 text-[13px] font-semibold text-white">
              {v}
              <button type="button" onClick={() => onChange(value.filter((_, k) => k !== i))} aria-label={`Quitar ${v}`} className="grid size-5 place-items-center rounded hover:bg-white/20"><X size={13} /></button>
            </motion.span>
          ))}
        </AnimatePresence>
        <input value={txt} onChange={(e) => setTxt(e.target.value)} placeholder={value.length ? "" : placeholder}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); agregar(); } else if (e.key === "Backspace" && !txt && value.length) onChange(value.slice(0, -1)); }}
          onBlur={() => txt.trim() && agregar()} className="h-8 min-w-[120px] flex-1 bg-transparent px-1.5 text-[14px] outline-none" />
      </div>
      {faltan.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {faltan.map((s) => (
            <button key={s} type="button" onClick={() => onChange([...value, s])} className="flex items-center gap-0.5 rounded-lg border border-dashed border-neutral-300 px-2 py-0.5 text-[12px] text-neutral-500 hover:border-neutral-900 hover:text-neutral-900"><Plus size={11} />{s}</button>
          ))}
        </div>
      )}
    </div>
  );
}
