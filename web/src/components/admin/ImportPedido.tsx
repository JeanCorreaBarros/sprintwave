"use client";
import { AnimatePresence, motion } from "motion/react";
import { FileUp, Loader2, Sparkles, Wand2 } from "lucide-react";
import { useRef, useState } from "react";
import { api, useAdmin } from "./AdminData";
import { Btn, inputCls } from "./ui";

export type LineaImport = { id: string; talla: string; qty: number; precio?: number };
export type ResultadoImport = { lineas: LineaImport[]; pedidoId?: string | null; cliente?: string; avisos?: string[] };
type PedidoApi = { pedido: { id: string; items: { id: string; talla: string; qty: number; precio: number }[]; cliente: { nombre: string } } };

const ID_RE = /(?:\/pedido\/|#|pedido[-_ ]?)([A-HJ-NP-Z2-9]{8})\b/i;

/** Si el texto o el nombre del archivo trae el número de pedido, lo saca */
export const idDe = (s: string) => s.match(ID_RE)?.[1]?.toUpperCase() || (/^[A-HJ-NP-Z2-9]{8}$/i.test(s.trim()) ? s.trim().toUpperCase() : null);

export async function cargarPedido(id: string): Promise<ResultadoImport> {
  const { pedido } = await api<PedidoApi>(`/api/admin/pedidos?id=${id}`);
  return { pedidoId: pedido.id, cliente: pedido.cliente.nombre, lineas: pedido.items.map((i) => ({ id: i.id, talla: i.talla, qty: i.qty, precio: i.precio })) };
}

/**
 * Caja para importar un pedido: número/link, texto de WhatsApp, imagen o PDF del comprobante
 * o cualquier captura (la lee la IA y la cruza con el catálogo).
 */
export function ImportPedido({ onResult, compact }: { onResult: (r: ResultadoImport) => void; compact?: boolean }) {
  const { A, productos, toast } = useAdmin();
  const [txt, setTxt] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const conIA = async (file?: File, texto?: string) => {
    if (!A?.openaiConfigurada) throw new Error("Este documento no es del catálogo. Para leerlo con IA, configura tu llave de OpenAI en Ajustes.");
    setBusy("La IA está leyendo el pedido…");
    const fd = new FormData();
    if (file) fd.append("archivo", file);
    if (texto) fd.append("texto", texto);
    const r = await api<{ pedidoId: string | null; lineas: (LineaImport & { leido: string; confianza: number })[]; noEncontrados: string[] }>("/api/admin/ai/leer-pedido", fd);
    // Si la IA encontró un número de pedido del catálogo, usamos los datos exactos
    if (r.pedidoId) { try { return await cargarPedido(r.pedidoId); } catch { /* no es nuestro, seguimos con lo leído */ } }
    const avisos = [
      ...r.lineas.filter((l) => l.confianza < 75).map((l) => `Revisa: “${l.leido}” → ${productos.find((p) => p.id === l.id)?.nombre}`),
      ...r.noEncontrados.map((n) => `No encontré en el catálogo: ${n}`),
    ];
    return { lineas: r.lineas, avisos };
  };

  const deTexto = async (t: string): Promise<ResultadoImport> => {
    const id = idDe(t);
    if (id) { try { return await cargarPedido(id); } catch { /* no es un pedido nuestro */ } }
    // formato antiguo: links /p/<id> con "Talla:" y "Cantidad:"
    const lineas: LineaImport[] = [];
    for (const b of t.split(/\n\s*\n/)) {
      const pid = b.match(/\/p\/([\w%-]+)/)?.[1];
      if (!pid || !productos.some((p) => p.id === decodeURIComponent(pid))) continue;
      lineas.push({ id: decodeURIComponent(pid), talla: b.match(/Talla:\s*\*?([\w/ ]+?)\*?(\s|\(|$)/)?.[1]?.trim() || "", qty: +(b.match(/Cantidad:\s*(\d+)/)?.[1] || 1) });
    }
    if (lineas.length) return { lineas };
    return conIA(undefined, t);
  };

  const run = async (fn: () => Promise<ResultadoImport>) => {
    try {
      setBusy((b) => b || "Buscando el pedido…");
      const r = await fn();
      if (!r.lineas.length) throw new Error("No encontré productos en ese pedido");
      onResult(r); setTxt("");
    } catch (e) { toast((e as Error).message, "err"); }
    finally { setBusy(null); }
  };
  const subir = (f?: File) => {
    if (!f) return;
    const id = idDe(f.name);
    run(async () => { if (id) { try { return await cargarPedido(id); } catch { /* lo leemos con IA */ } } return conIA(f); });
  };

  return (
    <div className="grid gap-3">
      <motion.div
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); subir(e.dataTransfer.files[0]); }}
        onClick={() => !busy && input.current?.click()}
        animate={{ scale: drag ? 1.02 : 1, borderColor: drag ? "#111" : "#d4d4d4" }}
        className={`relative grid cursor-pointer place-items-center overflow-hidden rounded-2xl border-2 border-dashed bg-neutral-50 px-4 text-center ${compact ? "py-6" : "py-10"}`}>
        <input ref={input} type="file" accept="image/*,application/pdf" hidden onChange={(e) => { subir(e.target.files?.[0]); e.target.value = ""; }} />
        <AnimatePresence mode="wait">
          {busy ? (
            <motion.div key="b" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center gap-2">
              <Loader2 className="animate-spin" /><b className="text-sm">{busy}</b>
            </motion.div>
          ) : (
            <motion.div key="i" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center gap-1.5">
              <span className="grid size-12 place-items-center rounded-2xl bg-neutral-900 text-white"><FileUp size={22} /></span>
              <b className="mt-1 text-sm">Arrastra aquí el comprobante, PDF o captura de WhatsApp</b>
              <span className="text-xs text-neutral-500">Los comprobantes del catálogo se leen al instante · otras imágenes las lee la IA <Sparkles size={12} className="inline" /></span>
            </motion.div>
          )}
        </AnimatePresence>
        {busy && <motion.span className="absolute inset-x-0 bottom-0 h-1 bg-neutral-900" initial={{ x: "-100%" }} animate={{ x: "100%" }} transition={{ repeat: Infinity, duration: 1.1, ease: "easeInOut" }} />}
      </motion.div>
      <div className="flex gap-2">
        <textarea rows={compact ? 2 : 3} className={`${inputCls} resize-none`} value={txt} onChange={(e) => setTxt(e.target.value)}
          placeholder="…o pega el número (#K7X2QM9A), el link del comprobante o el texto que te escribió el cliente" />
        <Btn disabled={!txt.trim() || !!busy} onClick={() => run(() => deTexto(txt))} className="shrink-0 self-stretch"><Wand2 size={16} />Importar</Btn>
      </div>
    </div>
  );
}
