"use client";
import { AnimatePresence, motion } from "motion/react";
import { Calculator, ExternalLink, Image as ImageIcon, RefreshCw, Search, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { api, costoPar, useAdmin } from "@/components/admin/AdminData";
import { ImportPedido, type ResultadoImport } from "@/components/admin/ImportPedido";
import { Btn, Card, inputCls, Page, Pill, Stat } from "@/components/admin/ui";
import { ConfirmDialog } from "@/components/ui/Modal";
import { money, waUrl } from "@/lib/format";
import { celularVisible } from "@/lib/cliente";

type Estado = "nuevo" | "confirmado" | "pagado" | "enviado" | "entregado" | "cancelado";
type Pedido = {
  id: string; fecha: string; estado: Estado; pares: number; total: number; ahorro: number; imagen: boolean; notaInterna?: string;
  items: { id: string; nombre: string; talla: string; qty: number; precio: number; imagen: string }[];
  cliente: { nombre: string; celular?: string; ciudad: string; direccion: string; nota: string };
};
const ESTADOS: [Estado, string, string][] = [
  ["nuevo", "Nuevo", "bg-blue-100 text-blue-800"], ["confirmado", "Confirmado", "bg-violet-100 text-violet-800"],
  ["pagado", "Pagado", "bg-emerald-100 text-emerald-800"], ["enviado", "Enviado", "bg-amber-100 text-amber-800"],
  ["entregado", "Entregado", "bg-neutral-200 text-neutral-800"], ["cancelado", "Cancelado", "bg-red-100 text-red-700"],
];

export default function Pedidos() {
  const { A, productos, toast } = useAdmin();
  const router = useRouter();
  const [lista, setLista] = useState<Pedido[] | null>(null);
  const [q, setQ] = useState("");
  const [filtro, setFiltro] = useState<Estado | "todos">("todos");
  const [borrar, setBorrar] = useState<Pedido | null>(null);
  const [abierto, setAbierto] = useState<string | null>(null);

  const cargar = useCallback(() => api<{ pedidos: Pedido[] }>("/api/admin/pedidos").then((r) => setLista(r.pedidos)).catch((e) => toast(e.message, "err")), [toast]);
  useEffect(() => { cargar(); }, [cargar]);

  const byId = useMemo(() => new Map(productos.map((p) => [p.id, p])), [productos]);
  /** Ganancia estimada: lo que paga el cliente − costo (con mayorista si el pedido llega al mínimo) */
  const ganancia = (p: Pedido) => {
    if (!A) return 0;
    const may = p.pares >= A.minimoMayorista;
    const costo = p.items.reduce((s, i) => {
      const pr = byId.get(i.id);
      const tienda = pr?.tallas.find((t) => t.talla === i.talla)?.precio ?? pr?.precio ?? i.precio;
      return s + costoPar(tienda, A, may) * i.qty;
    }, 0);
    return p.total - costo;
  };

  const visibles = (lista || []).filter((p) => (filtro === "todos" || p.estado === filtro) &&
    (!q.trim() || `${p.id} ${p.cliente.nombre} ${p.cliente.celular || ""} ${p.cliente.ciudad} ${p.items.map((i) => i.nombre).join(" ")}`.toLowerCase().includes(q.toLowerCase())));
  const activos = (lista || []).filter((p) => p.estado !== "cancelado");
  const nuevos = (lista || []).filter((p) => p.estado === "nuevo").length;

  const patch = async (id: string, body: Partial<Pedido>) => {
    setLista((l) => l && l.map((p) => (p.id === id ? { ...p, ...body } : p)));
    try { await api("/api/admin/pedidos", { id, ...body }, "PATCH"); } catch (e) { toast((e as Error).message, "err"); cargar(); }
  };
  const eliminar = async () => {
    if (!borrar) return;
    try { await api(`/api/admin/pedidos?id=${borrar.id}`, undefined, "DELETE"); setLista((l) => l && l.filter((p) => p.id !== borrar.id)); toast(`Pedido #${borrar.id} eliminado`); }
    catch (e) { toast((e as Error).message, "err"); }
    setBorrar(null);
  };
  const aCalculadora = (r: ResultadoImport) => {
    if (r.pedidoId) router.push(`/admin/calculadora?pedido=${r.pedidoId}`);
    else { sessionStorage.setItem("calc-import", JSON.stringify(r)); router.push("/admin/calculadora"); }
  };

  return (
    <Page title="Pedidos" sub="Todos los pedidos que tus clientes envían desde el catálogo. Sube el comprobante que te llegó por WhatsApp y calcula tu ganancia al instante."
      actions={<Btn variant="ghost" onClick={cargar}><RefreshCw size={16} />Actualizar</Btn>}>
      <div className="mb-5 grid gap-3 sm:grid-cols-4">
        <Stat label="Pedidos nuevos" value={nuevos} />
        <Stat label="Pedidos activos" value={activos.length} />
        <Stat label="Ventas (activos)" value={money(activos.reduce((s, p) => s + p.total, 0))} />
        <Stat label="Ganancia estimada" value={money(activos.reduce((s, p) => s + ganancia(p), 0))} tone="green" />
      </div>

      <Card title="Importar un pedido de WhatsApp">
        <ImportPedido onResult={aCalculadora} />
      </Card>

      <Card title="Historial" right={<label className="flex items-center gap-2 rounded-xl border border-neutral-200 px-3"><Search size={15} className="text-neutral-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar #, cliente, producto" className="h-9 w-44 outline-none" /></label>}>
        <div className="no-scrollbar mb-4 flex gap-1.5 overflow-x-auto">
          {([["todos", "Todos", ""], ...ESTADOS] as [Estado | "todos", string, string][]).map(([v, l]) => (
            <button key={v} onClick={() => setFiltro(v)} className={`relative shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold ${filtro === v ? "text-white" : "text-neutral-600 hover:bg-neutral-100"}`}>
              {filtro === v && <motion.span layoutId="filtro-ped" className="absolute inset-0 rounded-full bg-neutral-900" />}
              <span className="relative">{l} {v !== "todos" && <small className="opacity-70">{(lista || []).filter((p) => p.estado === v).length}</small>}</span>
            </button>
          ))}
        </div>

        {lista === null && <p className="py-10 text-center text-sm text-neutral-500">Cargando…</p>}
        {lista && !visibles.length && <p className="py-10 text-center text-sm text-neutral-500">{lista.length ? "Ningún pedido coincide." : "Aún no tienes pedidos. Cuando un cliente pida desde el catálogo aparecerá aquí."}</p>}

        <div className="grid gap-2">
          <AnimatePresence initial={false}>
            {visibles.map((p) => {
              const g = ganancia(p), est = ESTADOS.find((e) => e[0] === p.estado)!;
              const open = abierto === p.id;
              return (
                <motion.div key={p.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 40 }} className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
                  <button onClick={() => setAbierto(open ? null : p.id)} className="grid w-full items-center gap-3 p-3 text-left md:grid-cols-[auto_1.3fr_1fr_auto_auto_auto]">
                    <div className="flex -space-x-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {p.items.slice(0, 3).map((i, k) => <img key={k} src={i.imagen} alt="" className="size-11 rounded-xl border-2 border-white object-cover" />)}
                    </div>
                    <div className="min-w-0"><b className="font-mono">#{p.id}</b> <span className="text-sm text-neutral-500">· {new Date(p.fecha).toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short" })}</span>
                      <p className="truncate text-sm">{p.cliente.nombre || "Cliente sin nombre"}{p.cliente.ciudad ? ` · ${p.cliente.ciudad}` : ""}</p></div>
                    <p className="truncate text-sm text-neutral-600">{p.pares} par{p.pares > 1 ? "es" : ""} · {p.items.map((i) => `${i.nombre} T${i.talla}`).join(", ")}</p>
                    <b>{money(p.total)}</b>
                    <span className={`text-sm font-bold ${g < 0 ? "text-red-600" : "text-emerald-600"}`}>+{money(g)}</span>
                    <span className={`justify-self-start rounded-full px-2.5 py-1 text-xs font-bold md:justify-self-end ${est[2]}`}>{est[1]}</span>
                  </button>
                  <AnimatePresence>
                    {open && (
                      <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} className="overflow-hidden">
                        <div className="grid gap-4 border-t border-neutral-100 p-4 md:grid-cols-[1fr_260px]">
                          <div className="grid gap-3">
                            <div className="flex flex-wrap gap-1.5">
                              {ESTADOS.map(([v, l, c]) => (
                                <button key={v} onClick={() => patch(p.id, { estado: v })} className={`rounded-full px-3 py-1 text-xs font-bold transition ${p.estado === v ? c + " ring-2 ring-neutral-900/20" : "bg-neutral-100 text-neutral-500 hover:bg-neutral-200"}`}>{l}</button>
                              ))}
                            </div>
                            <ul className="divide-y divide-neutral-100 rounded-xl border border-neutral-100 text-sm">
                              {p.items.map((i, k) => <li key={k} className="flex justify-between gap-2 px-3 py-2"><span>{i.nombre} · <b>T{i.talla}</b> x{i.qty}</span><b>{money(i.precio * i.qty)}</b></li>)}
                            </ul>
                            <div className="grid gap-1 rounded-xl bg-neutral-50 p-3 text-sm">
                              <p><b>{p.cliente.nombre || "Sin nombre"}</b>{p.cliente.celular ? <> · {celularVisible(p.cliente.celular)}</> : null}</p>
                              {(p.cliente.ciudad || p.cliente.direccion) && <p className="text-neutral-600">{[p.cliente.ciudad, p.cliente.direccion].filter(Boolean).join(" · ")}</p>}
                              {p.cliente.nota && <p className="italic text-neutral-500">“{p.cliente.nota}”</p>}
                              {p.cliente.celular && (
                                <a href={waUrl("57" + p.cliente.celular, `¡Hola ${p.cliente.nombre.split(" ")[0]}! Te escribo por tu pedido #${p.id} 👟`)} target="_blank"
                                  className="mt-1 inline-flex w-fit items-center gap-2 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700">Escribirle por WhatsApp</a>
                              )}
                            </div>
                            <textarea rows={2} defaultValue={p.notaInterna || ""} onBlur={(e) => e.target.value !== (p.notaInterna || "") && patch(p.id, { notaInterna: e.target.value })}
                              placeholder="Nota interna (solo tú la ves): guía de envío, pago recibido…" className={inputCls} />
                            <div className="flex flex-wrap gap-2">
                              <Btn onClick={() => router.push(`/admin/calculadora?pedido=${p.id}`)}><Calculator size={16} />Calcular margen</Btn>
                              <a href={`/pedido/${p.id}`} target="_blank" className="inline-flex items-center gap-2 rounded-xl border border-neutral-200 px-4 py-2 text-sm font-semibold hover:bg-neutral-50">Comprobante <ExternalLink size={14} /></a>
                              <Btn variant="red" onClick={() => setBorrar(p)}><Trash2 size={16} />Eliminar</Btn>
                            </div>
                          </div>
                          {p.imagen ? (
                            <a href={`/pedido/${p.id}/imagen`} target="_blank" className="block max-h-80 overflow-hidden rounded-xl border border-neutral-200">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={`/pedido/${p.id}/imagen`} alt="Comprobante" className="w-full" />
                            </a>
                          ) : <div className="grid place-items-center rounded-xl bg-neutral-50 p-6 text-center text-xs text-neutral-400"><ImageIcon />Sin imagen</div>}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
        <p className="mt-3 text-xs text-neutral-500">La ganancia es estimada con tu costo actual{A ? ` (−${A.descuentoMayorista}% si el pedido tiene ${A.minimoMayorista}+ pares)` : ""}, sin envío. Para el cálculo exacto usa “Calcular margen”.</p>
      </Card>

      <ConfirmDialog open={!!borrar} title={`¿Eliminar el pedido #${borrar?.id}?`} text="Se borra del historial junto con su comprobante. No se puede deshacer."
        confirmLabel="Sí, eliminar" danger onConfirm={eliminar} onCancel={() => setBorrar(null)} />
    </Page>
  );
}
