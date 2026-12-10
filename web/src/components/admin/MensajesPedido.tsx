"use client";
import { AnimatePresence, motion } from "motion/react";
import { Check, ChevronDown, Copy, Pencil, Plus, Send, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { waUrl } from "@/lib/format";
import { conDomicilio, llenarMensaje, MENSAJES_DEFAULT, VARIABLES, type PlantillaMensaje } from "@/lib/mensajesPedido";
import { calcularDomicilio, type ConfigDomicilios } from "@/lib/domicilios";
import { Modal } from "../ui/Modal";
import { useAdmin } from "./AdminData";
import { Btn, inputCls } from "./ui";

type Datos = { tienda: string; whatsapp: string; dia: string; min: number; max: number; domicilios: ConfigDomicilios; gratisDesde: number; domiGratis?: string[] };
type Resp = { mensajes: PlantillaMensaje[]; datos: Datos };

// Se piden una sola vez y se comparten entre todos los pedidos abiertos
let cache: Promise<Resp> | null = null;
/** Después de cambiar las zonas de domicilio, los mensajes se vuelven a pedir */
export const recargarMensajes = () => { cache = null; };
/** Los datos de los mensajes (zonas de domicilio, productos con domicilio gratis…), compartidos */
export const datosMensajes = () => cargar().then((r) => r.datos);
const cargar = (otra = false) => { if (!cache || otra) cache = fetch("/api/admin/mensajes-pedido").then((r) => r.json()); return cache; };

const CLAVE = (id: string) => `msj-enviados-${id}`;

/** En cada pedido: los mensajes en orden, listos para copiar o abrir en el WhatsApp del cliente */
export function MensajesPedido({ p, master }: { p: { id: string; total: number; pares: number; items?: { id: string }[]; premio?: { tipo: string }; cliente: { nombre?: string; celular?: string; ciudad?: string; direccion?: string } }; master: boolean }) {
  const { toast } = useAdmin();
  const [r, setR] = useState<Resp | null>(null);
  const [enviados, setEnviados] = useState<string[]>([]);
  const [ver, setVer] = useState<string | null>(null);
  const [editar, setEditar] = useState(false);
  useEffect(() => {
    cargar().then(setR).catch(() => {});
    try { setEnviados(JSON.parse(localStorage.getItem(CLAVE(p.id)) || "[]")); } catch {}
  }, [p.id]);
  if (!r) return null;
  const calc = r?.datos.domicilios ? calcularDomicilio(r.datos.domicilios, p.cliente, p.pares, r.datos.gratisDesde) : undefined;
  // todos los productos del pedido traen domicilio gratis (1.1)
  const todoGratis = !!p.items?.length && p.items.every((i) => r.datos.domiGratis?.includes(i.id));
  const dom = calc && (todoGratis || p.premio?.tipo === "envio") ? { ...calc, valor: 0, gratis: true } : calc;
  const texto = (m: PlantillaMensaje) => llenarMensaje(conDomicilio(m), { ...r.datos, cliente: p.cliente.nombre || "", pedido: p.id, total: p.total, domicilio: dom });
  const marcar = (id: string) => {
    const l = [...new Set([...enviados, id])]; setEnviados(l);
    try { localStorage.setItem(CLAVE(p.id), JSON.stringify(l)); } catch {}
  };
  const copiar = async (m: PlantillaMensaje) => {
    try { await navigator.clipboard.writeText(texto(m)); marcar(m.id); toast("Mensaje copiado ✔ — pégalo en el chat del cliente"); }
    catch { toast("No se pudo copiar", "err"); }
  };
  const cel = p.cliente.celular?.replace(/\D/g, "").slice(-10);

  return (
    <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1"><b className="text-sm">📲 Mensajes para enviarle al cliente</b>
        {dom && <span title="Se calcula con la ciudad o dirección del cliente. Cambia los valores en Ajustes → Domicilios." className={`ml-2 rounded-full px-2 py-0.5 text-[11.5px] font-semibold ${dom.gratis ? "bg-emerald-100 text-emerald-800" : dom.valor === null ? "bg-amber-100 text-amber-800" : "bg-white text-neutral-700 ring-1 ring-neutral-200"}`}>🚚 {dom.zona}: {dom.gratis ? "GRATIS" : dom.valor === null ? "por confirmar" : "$" + dom.valor.toLocaleString("es-CO")}</span>}</div>
        {master && <button onClick={() => setEditar(true)} className="flex items-center gap-1 text-xs font-semibold text-neutral-600 hover:text-neutral-900"><Pencil size={13} />Editar mensajes</button>}
      </div>
      <ol className="grid gap-2">
        {r.mensajes.map((m, i) => {
          const ok = enviados.includes(m.id);
          return (
            <li key={m.id} className={`rounded-lg border bg-white ${ok ? "border-emerald-300" : "border-neutral-200"}`}>
              <div className="flex flex-wrap items-center gap-2 p-2">
                <span className={`grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold ${ok ? "bg-emerald-600 text-white" : "bg-neutral-900 text-white"}`}>{ok ? <Check size={13} /> : i + 1}</span>
                <button onClick={() => setVer(ver === m.id ? null : m.id)} className="flex flex-1 items-center gap-1 text-left text-sm font-semibold">
                  {m.titulo || `Mensaje ${i + 1}`}<ChevronDown size={14} className={`transition ${ver === m.id ? "rotate-180" : ""}`} />
                </button>
                <Btn variant="ghost" className="!px-2.5 !py-1.5 text-xs" onClick={() => copiar(m)}><Copy size={13} />Copiar</Btn>
                {cel && <a href={waUrl("57" + cel, texto(m))} target="_blank" rel="noopener" onClick={() => marcar(m.id)}
                  className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"><Send size={13} />Enviar</a>}
              </div>
              <AnimatePresence>
                {ver === m.id && (
                  <motion.pre initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }}
                    className="overflow-hidden whitespace-pre-wrap border-t border-neutral-100 px-3 font-sans text-[12.5px] leading-relaxed text-neutral-700">
                    <div className="py-2">{texto(m)}</div>
                  </motion.pre>
                )}
              </AnimatePresence>
            </li>
          );
        })}
      </ol>
      <p className="mt-2 text-[11.5px] text-neutral-500">“Copiar” lo deja listo para pegar; “Enviar” abre el chat del cliente con el mensaje escrito. Los enviados quedan con ✓.</p>
      {editar && <EditorMensajes inicial={r.mensajes} onClose={() => setEditar(false)} onGuardado={(m) => { cache = Promise.resolve({ ...r, mensajes: m }); setR({ ...r, mensajes: m }); }} />}
    </div>
  );
}

function EditorMensajes({ inicial, onClose, onGuardado }: { inicial: PlantillaMensaje[]; onClose: () => void; onGuardado: (m: PlantillaMensaje[]) => void }) {
  const { toast } = useAdmin();
  const [l, setL] = useState(inicial);
  const [guardando, setGuardando] = useState(false);
  const set = (i: number, p: Partial<PlantillaMensaje>) => setL(l.map((x, k) => (k === i ? { ...x, ...p } : x)));
  const guardar = async () => {
    setGuardando(true);
    try {
      const r = await fetch("/api/admin/mensajes-pedido", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mensajes: l }) });
      const j = await r.json(); if (!r.ok) throw new Error(j.error || "No se pudo guardar");
      onGuardado(j.mensajes); toast("Mensajes guardados ✔"); onClose();
    } catch (e) { toast((e as Error).message, "err"); }
    setGuardando(false);
  };
  return (
    <Modal open onClose={onClose} title="Mensajes para los pedidos">
      <div className="grid max-h-[70vh] gap-3 overflow-y-auto text-neutral-900">
        <p className="text-[12.5px] text-neutral-500">Se muestran en este orden en cada pedido. Variables: <code className="text-[11.5px]">{VARIABLES}</code>. Para negrita en WhatsApp usa <code>*texto*</code>.</p>
        {l.map((m, i) => (
          <div key={m.id + i} className="grid gap-2 rounded-xl border border-neutral-200 p-3">
            <div className="flex gap-2">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-neutral-900 text-sm font-bold text-white">{i + 1}</span>
              <input className={inputCls} value={m.titulo} onChange={(e) => set(i, { titulo: e.target.value })} placeholder="Título (solo lo ves tú)" />
              <button onClick={() => setL(l.filter((_, k) => k !== i))} aria-label="Quitar" className="rounded-xl px-2 text-red-600 hover:bg-red-50"><Trash2 size={16} /></button>
            </div>
            <textarea rows={9} className={`${inputCls} font-mono text-[12.5px]`} value={m.texto} onChange={(e) => set(i, { texto: e.target.value })} />
          </div>
        ))}
        <div className="flex flex-wrap gap-2">
          <Btn variant="ghost" onClick={() => setL([...l, { id: "m" + Date.now().toString(36), titulo: "Nuevo mensaje", texto: "" }])} disabled={l.length >= 10}><Plus size={15} />Agregar mensaje</Btn>
          <Btn variant="ghost" onClick={() => { if (confirm("¿Volver a los mensajes originales?")) setL(MENSAJES_DEFAULT); }}>Restaurar originales</Btn>
          <Btn onClick={guardar} disabled={guardando} className="ml-auto">{guardando ? "Guardando…" : "Guardar"}</Btn>
        </div>
      </div>
    </Modal>
  );
}
