"use client";
import { AnimatePresence, motion } from "motion/react";
import { Check, ChevronDown, Download, ExternalLink, Loader2, MessageCircle, Pencil, RefreshCw, Search, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { api, useAdmin } from "@/components/admin/AdminData";
import { Btn, Card, inputCls, Page, Segmented, Stat } from "@/components/admin/ui";
import { celularVisible } from "@/lib/cliente";
import { ConfirmDialog } from "@/components/ui/Modal";
import { money, waUrl } from "@/lib/format";

type PedidoC = { id: string; fecha: string; estado: string; total: number; pares: number; items: { nombre: string; talla: string; qty: number; imagen: string }[] };
type Cliente = {
  clave: string; nombre: string; celular: string; ciudad: string; direccion: string; notas: string; creado: string; actualizado: string;
  pedidos: PedidoC[]; totalComprado: number; pares: number; ultimo: string; tallas: string[];
};
type Orden = "recientes" | "compras" | "nombre";

const ESTADO: Record<string, string> = {
  nuevo: "bg-blue-100 text-blue-800", confirmado: "bg-violet-100 text-violet-800", pagado: "bg-emerald-100 text-emerald-800",
  enviado: "bg-amber-100 text-amber-800", entregado: "bg-neutral-200 text-neutral-800", cancelado: "bg-red-100 text-red-700",
};
const fecha = (s: string) => (s ? new Date(s).toLocaleDateString("es-CO", { day: "numeric", month: "short", year: "numeric" }) : "—");
const hace = (s: string) => {
  if (!s) return "";
  const d = Math.floor((Date.now() - new Date(s).getTime()) / 864e5);
  return d <= 0 ? "hoy" : d === 1 ? "ayer" : d < 30 ? `hace ${d} días` : d < 365 ? `hace ${Math.floor(d / 30)} meses` : `hace ${Math.floor(d / 365)} años`;
};
const iniciales = (n: string) => n.trim().split(/\s+/).slice(0, 2).map((x) => x[0]).join("").toUpperCase() || "?";

export default function Clientes() {
  const { toast } = useAdmin();
  const [lista, setLista] = useState<Cliente[] | null>(null);
  const [cargando, setCargando] = useState(false);
  const [q, setQ] = useState("");
  const [orden, setOrden] = useState<Orden>("recientes");
  const [abierto, setAbierto] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    try { setLista((await api<{ clientes: Cliente[] }>("/api/admin/clientes")).clientes); }
    catch (e) { toast((e as Error).message, "err"); }
    finally { setCargando(false); }
  }, [toast]);
  useEffect(() => { cargar(); }, [cargar]);

  const vistos = useMemo(() => {
    const w = q.toLowerCase().split(/\s+/).filter(Boolean);
    const l = (lista || []).filter((c) => w.every((t) => `${c.nombre} ${c.celular} ${c.ciudad} ${c.direccion} ${c.notas} ${c.pedidos.map((p) => p.id).join(" ")}`.toLowerCase().includes(t)));
    return [...l].sort((a, b) => orden === "compras" ? b.totalComprado - a.totalComprado : orden === "nombre" ? a.nombre.localeCompare(b.nombre) : (b.ultimo || b.actualizado).localeCompare(a.ultimo || a.actualizado));
  }, [lista, q, orden]);

  const total = lista?.length || 0;
  const recurrentes = (lista || []).filter((c) => c.pedidos.filter((p) => p.estado !== "cancelado").length > 1).length;
  const vendido = (lista || []).reduce((s, c) => s + c.totalComprado, 0);
  const nuevosMes = (lista || []).filter((c) => Date.now() - new Date(c.creado).getTime() < 30 * 864e5).length;

  const actualizar = (c: Cliente) => setLista((l) => l && l.map((x) => (x.clave === c.clave ? c : x)));

  // eliminar clientes sin pedidos (uno o todos de una vez); los que tienen historial no se pueden borrar
  const sinHistorial = (lista || []).filter((c) => !c.pedidos.length);
  const [borrar, setBorrar] = useState<Cliente[] | null>(null);
  const [borrando, setBorrando] = useState(false);
  const confirmarBorrar = async () => {
    if (!borrar) return;
    setBorrando(true);
    try {
      const { borrados } = await api<{ borrados: string[] }>("/api/admin/clientes", { claves: borrar.map((c) => c.clave) }, "DELETE");
      setLista((l) => l && l.filter((c) => !borrados.includes(c.clave)));
      toast(borrados.length === 1 ? "Cliente eliminado" : `${borrados.length} clientes eliminados`);
    } catch (e) { toast((e as Error).message, "err"); }
    finally { setBorrando(false); setBorrar(null); }
  };

  // Descargar la base en un archivo que abre Excel
  const descargar = () => {
    const filas = [["Nombre", "Celular", "Ciudad", "Dirección", "Pedidos", "Pares", "Total comprado", "Tallas", "Primer pedido", "Último pedido", "Notas"],
      ...vistos.map((c) => [c.nombre, c.celular, c.ciudad, c.direccion, c.pedidos.length, c.pares, c.totalComprado, c.tallas.join(" / "), fecha(c.creado), fecha(c.ultimo), c.notas])];
    const csv = "﻿" + filas.map((f) => f.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(";")).join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = `clientes-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  return (
    <Page title="Clientes" sub="Cada persona que hace un pedido queda guardada aquí con sus datos y su historial de compras."
      actions={<div className="flex gap-2">
        {sinHistorial.length > 0 && <Btn variant="ghost" onClick={() => setBorrar(sinHistorial)}><Trash2 size={16} />Eliminar sin historial ({sinHistorial.length})</Btn>}
        <Btn variant="ghost" onClick={descargar} disabled={!vistos.length}><Download size={16} />Descargar (Excel)</Btn>
        <Btn variant="ghost" onClick={cargar} disabled={cargando}><RefreshCw size={16} className={cargando ? "animate-spin" : ""} />Actualizar</Btn>
      </div>}>
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Clientes" value={total} sub={nuevosMes ? `${nuevosMes} nuevos este mes` : undefined} />
        <Stat label="Recurrentes" value={recurrentes} sub="compraron más de una vez" />
        <Stat label="Total vendido" value={money(vendido)} tone="green" sub="sin cancelados" />
        <Stat label="Promedio por cliente" value={money(total ? Math.round(vendido / total) : 0)} />
      </div>

      <Card>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nombre, celular, ciudad o # de pedido…" className={`${inputCls} pl-9`} />
          </div>
          <Segmented id="orden-cli" value={orden} onChange={setOrden} options={[["recientes", "Recientes"], ["compras", "Más compran"], ["nombre", "A–Z"]]} />
        </div>

        {!lista ? (
          <p className="flex items-center gap-2 py-10 text-neutral-500"><Loader2 className="animate-spin" size={18} />Cargando clientes…</p>
        ) : !vistos.length ? (
          <p className="py-10 text-center text-neutral-500">{q ? "Nadie coincide con tu búsqueda." : "Todavía no hay clientes. Aparecerán aquí con su primer pedido."}</p>
        ) : (
          <ul className="grid gap-2">
            {vistos.map((c) => (
              <FilaCliente key={c.clave} c={c} abierto={abierto === c.clave} alternar={() => setAbierto(abierto === c.clave ? null : c.clave)} alGuardar={actualizar} alBorrar={() => setBorrar([c])} />
            ))}
          </ul>
        )}
      </Card>
      <ConfirmDialog open={!!borrar} danger confirmLabel={borrando ? "Eliminando…" : "Sí, eliminar"} onCancel={() => !borrando && setBorrar(null)} onConfirm={confirmarBorrar}
        title={borrar?.length === 1 ? `¿Eliminar a ${borrar[0].nombre || "este cliente"}?` : `¿Eliminar ${borrar?.length} clientes sin historial?`}
        text={`${borrar?.length === 1 ? "No tiene pedidos. Se borrarán sus datos" : "Ninguno tiene pedidos. Se borrarán sus datos"} (nombre, celular, dirección y notas) y no se puede deshacer. Si vuelve a pedir, se guarda de nuevo solo.`} />
    </Page>
  );
}

function FilaCliente({ c, abierto, alternar, alGuardar, alBorrar }: { c: Cliente; abierto: boolean; alternar: () => void; alGuardar: (c: Cliente) => void; alBorrar: () => void }) {
  const { toast } = useAdmin();
  const [edit, setEdit] = useState(false);
  const [f, setF] = useState({ nombre: c.nombre, ciudad: c.ciudad, direccion: c.direccion, notas: c.notas });
  const [busy, setBusy] = useState(false);
  const validos = c.pedidos.filter((p) => p.estado !== "cancelado").length;

  const guardar = async () => {
    setBusy(true);
    try {
      await api("/api/admin/clientes", { clave: c.clave, ...f }, "PATCH");
      alGuardar({ ...c, ...f }); setEdit(false); toast("Cliente actualizado ✔");
    } catch (e) { toast((e as Error).message, "err"); }
    finally { setBusy(false); }
  };

  return (
    <li className={`overflow-hidden rounded-2xl border transition ${abierto ? "border-neutral-900" : "border-neutral-200"}`}>
      <button onClick={alternar} className="flex w-full items-center gap-3 p-3 text-left hover:bg-neutral-50">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-neutral-900 text-sm font-bold text-white">{iniciales(c.nombre)}</span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{c.nombre || "Sin nombre"}{validos > 1 && <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">⭐ {validos} compras</span>}</p>
          <p className="truncate text-xs text-neutral-500">{[c.celular && celularVisible(c.celular), c.ciudad, c.ultimo && `último pedido ${hace(c.ultimo)}`].filter(Boolean).join(" · ")}</p>
        </div>
        <div className="hidden text-right sm:block">
          <b>{money(c.totalComprado)}</b>
          <p className="text-xs text-neutral-500">{c.pedidos.length} pedido{c.pedidos.length === 1 ? "" : "s"} · {c.pares} par{c.pares === 1 ? "" : "es"}</p>
        </div>
        <ChevronDown size={18} className={`shrink-0 text-neutral-400 transition ${abierto ? "rotate-180" : ""}`} />
      </button>

      <AnimatePresence initial={false}>
        {abierto && (
          <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} className="overflow-hidden">
            <div className="grid gap-4 border-t border-neutral-100 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
              {/* Datos */}
              <div className="grid content-start gap-3">
                {edit ? (
                  <div className="grid gap-2 text-sm">
                    {([["nombre", "Nombre"], ["ciudad", "Ciudad"], ["direccion", "Dirección y barrio"]] as const).map(([k, l]) => (
                      <label key={k} className="grid gap-1 text-[12px] font-semibold text-neutral-600">{l}
                        <input value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} className={`${inputCls} py-2`} />
                      </label>
                    ))}
                    <label className="grid gap-1 text-[12px] font-semibold text-neutral-600">Notas (solo tú las ves)
                      <textarea rows={3} value={f.notas} onChange={(e) => setF({ ...f, notas: e.target.value })} placeholder="Ej: calza 38, prefiere Nike, paga contraentrega…" className={inputCls} />
                    </label>
                    <div className="flex gap-2">
                      <Btn onClick={guardar} disabled={busy}><Check size={16} />{busy ? "Guardando…" : "Guardar"}</Btn>
                      <Btn variant="ghost" onClick={() => { setEdit(false); setF({ nombre: c.nombre, ciudad: c.ciudad, direccion: c.direccion, notas: c.notas }); }}><X size={16} />Cancelar</Btn>
                    </div>
                    {c.celular && <p className="text-[11.5px] text-neutral-500">El celular es su identificación: para cambiarlo, edítalo dentro de su pedido.</p>}
                  </div>
                ) : (
                  <div className="relative grid gap-1.5 rounded-xl bg-neutral-50 p-3 pr-20 text-sm">
                    <button onClick={() => setEdit(true)} className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-neutral-600 hover:bg-neutral-200"><Pencil size={13} />Editar</button>
                    <p><b>{c.nombre || "Sin nombre"}</b></p>
                    {c.celular && <p>📱 {celularVisible(c.celular)}</p>}
                    {(c.ciudad || c.direccion) && <p className="text-neutral-600">📍 {[c.ciudad, c.direccion].filter(Boolean).join(" · ")}</p>}
                    {c.tallas.length > 0 && <p className="text-neutral-600">👟 Tallas que pide: <b>{c.tallas.join(", ")}</b></p>}
                    <p className="text-neutral-500">Cliente desde {fecha(c.creado)}</p>
                    {c.notas ? <p className="mt-1 whitespace-pre-line rounded-lg bg-amber-50 p-2 text-amber-900">📝 {c.notas}</p>
                      : <button onClick={() => setEdit(true)} className="w-fit text-xs text-neutral-500 underline">+ Agregar nota</button>}
                  </div>
                )}
                {c.celular && (
                  <a href={waUrl("57" + c.celular, `¡Hola ${c.nombre.split(" ")[0] || ""}! 👋`)} target="_blank"
                    className="inline-flex w-fit items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"><MessageCircle size={16} />Escribirle por WhatsApp</a>
                )}
              </div>

              {/* Historial */}
              <div>
                <p className="mb-2 text-[12px] font-bold uppercase tracking-wider text-neutral-500">Historial de pedidos</p>
                {!c.pedidos.length ? (
                  <div className="grid gap-2 rounded-xl border border-dashed border-neutral-300 p-3 text-sm text-neutral-500">
                    <p>No tiene pedidos guardados (nunca pidió o sus pedidos fueron eliminados).</p>
                    <button onClick={alBorrar} className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-[13px] font-semibold text-red-600 hover:bg-red-50"><Trash2 size={14} />Eliminar cliente</button>
                  </div>
                ) : (
                  <ul className="grid gap-2">
                    {c.pedidos.map((p) => (
                      <li key={p.id} className="flex items-center gap-3 rounded-xl border border-neutral-200 p-2.5">
                        <div className="flex -space-x-3">
                          {p.items.slice(0, 3).map((i, k) => (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img key={k} src={i.imagen} alt="" className="size-10 rounded-lg border-2 border-white object-cover" />
                          ))}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm"><b>#{p.id}</b> <span className="text-neutral-500">· {fecha(p.fecha)}</span></p>
                          <p className="truncate text-xs text-neutral-500">{p.items.map((i) => `${i.nombre} T${i.talla}${i.qty > 1 ? ` x${i.qty}` : ""}`).join(", ")}</p>
                        </div>
                        <div className="text-right">
                          <b className="text-sm">{money(p.total)}</b>
                          <p><span className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold capitalize ${ESTADO[p.estado] || ""}`}>{p.estado}</span></p>
                        </div>
                        <Link href={`/admin/pedidos?q=${p.id}`} title="Ver pedido" className="grid size-8 place-items-center rounded-lg text-neutral-500 hover:bg-neutral-100"><ExternalLink size={15} /></Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
}
