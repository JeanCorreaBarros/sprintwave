"use client";
import { motion } from "motion/react";
import { Globe } from "lucide-react";
import { waUrl } from "@/lib/format";
import { etiquetaRed, linkRed, REDES, type RedId } from "@/lib/redes";
import { WhatsAppIcon } from "../ui/WhatsAppIcon";
import { useCatalog } from "./context";

/** Íconos simples de cada red (trazos propios, sin logos de terceros incrustados) */
export function IconoRed({ id, size = 22 }: { id: RedId; size?: number }) {
  const p = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (id) {
    case "instagram": return <svg {...p}><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" /></svg>;
    case "facebook": return <svg {...p}><path d="M15 3h-2.5A3.5 3.5 0 0 0 9 6.5V10H6.5v3.5H9V21h3.5v-7.5H15l.5-3.5h-3V7a1 1 0 0 1 1-1H15z" /></svg>;
    case "tiktok": return <svg {...p}><path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5" /><path d="M14 3c.5 2.8 2.3 4.5 5 4.8" /></svg>;
    case "youtube": return <svg {...p}><rect x="2.5" y="5.5" width="19" height="13" rx="4" /><path d="M10.5 9.5v5l4.5-2.5z" fill="currentColor" /></svg>;
    case "x": return <svg {...p}><path d="M4 4l16 16M20 4L4 20" /></svg>;
    case "telegram": return <svg {...p}><path d="M21 4 3 11l6.5 2.2L12 20l3.2-4.3L19.5 19z" /><path d="m9.5 13.2 7-5.2" /></svg>;
    default: return <Globe size={size} />;
  }
}

/** Lista de redes configuradas (en el orden de REDES) */
export function useRedes() {
  const { A } = useCatalog();
  return REDES.map((r) => {
    const v = r.id === "instagram" ? A.instagram : A.redes?.[r.id] || "";
    const url = linkRed(r.id, v);
    return url ? { ...r, url, etiqueta: etiquetaRed(r.id, v) } : null;
  }).filter((x): x is NonNullable<typeof x> => !!x);
}

/** Bloque "Síguenos" al final del inicio */
export function RedesSociales() {
  const { A } = useCatalog();
  const redes = useRedes();
  if (!redes.length) return null;
  return (
    <motion.section initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
      className="mb-4 mt-8 rounded-3xl border border-line bg-card p-5 text-center">
      <h2 className="font-display text-[21px] font-extrabold uppercase tracking-wide">Síguenos</h2>
      <p className="mt-0.5 text-[13px] text-muted">Novedades, promos y lanzamientos primero en nuestras redes.</p>
      <div className="mt-4 flex flex-wrap justify-center gap-2.5">
        {redes.map((r, i) => (
          <motion.a key={r.id} href={r.url} target="_blank" rel="noopener noreferrer" aria-label={`${r.nombre} ${r.etiqueta}`}
            initial={{ opacity: 0, scale: 0.8 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }}
            whileHover={{ y: -3 }} whileTap={{ scale: 0.94 }}
            className="flex min-w-[96px] flex-col items-center gap-1.5 rounded-2xl border border-line px-3 py-3">
            <span className="grid size-11 place-items-center rounded-full text-white" style={{ background: r.color }}><IconoRed id={r.id} /></span>
            <b className="text-[12.5px]">{r.nombre}</b>
            <span className="max-w-[120px] truncate text-[11.5px] text-muted">{r.etiqueta}</span>
          </motion.a>
        ))}
        {A.whatsapp && (
          <motion.a href={waUrl(A.whatsapp, "¡Hola! 👋")} target="_blank" rel="noopener" whileHover={{ y: -3 }} whileTap={{ scale: 0.94 }}
            className="flex min-w-[96px] flex-col items-center gap-1.5 rounded-2xl border border-line px-3 py-3">
            <span className="grid size-11 place-items-center rounded-full bg-[#25D366] text-white"><WhatsAppIcon size={22} /></span>
            <b className="text-[12.5px]">WhatsApp</b>
            <span className="text-[11.5px] text-muted">{A.whatsappVisible}</span>
          </motion.a>
        )}
      </div>
    </motion.section>
  );
}
