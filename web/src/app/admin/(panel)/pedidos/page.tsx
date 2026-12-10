"use client";
import { AnimatePresence, motion } from "motion/react";
import { BellOff, BellRing, Calculator, Check, Pencil, X, Receipt, ExternalLink, Image as ImageIcon, Loader2, MessageCircle, RefreshCw, Search, Send, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api, costoPar, useAdmin } from "@/components/admin/AdminData";
import { ImportPedido, type ResultadoImport } from "@/components/admin/ImportPedido";
import { Btn, Card, inputCls, Page, Pill, Stat } from "@/components/admin/ui";
import { ConfirmDialog } from "@/components/ui/Modal";
import { FacturaModal } from "@/components/admin/FacturaModal";
import { money, waUrl } from "@/lib/format";
import { celularVisible } from "@/lib/cliente";
import { CiudadPicker } from "@/components/catalog/CiudadPicker";
import { MensajesPedido } from "@/components/admin/MensajesPedido";

type Estado = "nuevo" | "confirmado" | "pagado" | "enviado" | "entregado" | "cancelado";
type Pedido = {
  id: string; fecha: string; estado: Estado; pares: number; total: number; ahorro: number; imagen: boolean; notaInterna?: string;
  items: { id: string; nombre: string; talla: string; qty: number; precio: number; imagen: string }[];
  cliente: { nombre: string; celular?: string; ciudad: string; direccion: string; nota: string };
  mensajes?: Mensaje[]; leidoTienda?: number; notificaciones?: number; catalogo?: string;
  /** premio de la ruleta usado en este pedido */
  premio?: { texto: string; tipo: string; descuento: number };
  /** vendedor al que se le atribuye la venta */
  vendedor?: string; vendedorOrigen?: "link" | "manual";
};
type VendedorMin = { id: string; nombre: string; activo: boolean };
type Mensaje = { de: "tienda" | "cliente"; texto: string; fecha: string };
const sinLeer = (p: Pedido) => (p.mensajes || []).slice(p.leidoTienda || 0).filter((m) => m.de === "cliente").length;
// Cada cuánto se actualiza sola la lista (0 = apagado). Se guarda en este navegador.
const OPCIONES_AUTO: [number, string][] = [[0, "Apagada"], [10, "Cada 10 s"], [15, "Cada 15 s"], [30, "Cada 30 s"], [60, "Cada 1 min"], [120, "Cada 2 min"], [300, "Cada 5 min"]];
const leerAuto = () => { try { const n = Number(localStorage.getItem("pedidos-auto")); return OPCIONES_AUTO.some(([v]) => v === n) && localStorage.getItem("pedidos-auto") !== null ? n : 15; } catch { return 15; } };
const tiempo = (s: number) => (s < 60 ? `${s} s` : s < 3600 ? `${Math.floor(s / 60)} min` : `${Math.floor(s / 3600)} h`);
const ESTADOS: [Estado, string, string][] = [
  ["nuevo", "Nuevo", "bg-blue-100 text-blue-800"], ["confirmado", "Confirmado", "bg-violet-100 text-violet-800"],
  ["pagado", "Pagado", "bg-emerald-100 text-emerald-800"], ["enviado", "Enviado", "bg-amber-100 text-amber-800"],
  ["entregado", "Entregado", "bg-neutral-200 text-neutral-800"], ["cancelado", "Cancelado", "bg-red-100 text-red-700"],
];

export default function Pedidos() {
  const { A, productos, toast, yo } = useAdmin();
  const master = !!yo?.master;
  const cats = yo?.catalogos || [];
  const catDe = (p: Pedido) => cats.find((c) => c.id === (p.catalogo || "tenis"));
  const [fcat, setFcat] = useState("");
  const router = useRouter();
  const [lista, setLista] = useState<Pedido[] | null>(null);
  const [q, setQ] = useState("");
  // desde Clientes: /admin/pedidos?q=ID abre la búsqueda de ese pedido
  useEffect(() => { const s = new URLSearchParams(location.search); const x = s.get("q"); if (x) setQ(x); const v = s.get("vendedor"); if (v) setFvend(v); }, []);
  // Vendedores (solo el dueño): para filtrar y reasignar pedidos
  const [vendedores, setVendedores] = useState<VendedorMin[]>([]);
  const [fvend, setFvend] = useState("");
  useEffect(() => { if (master) api<{ vendedores: VendedorMin[] }>("/api/admin/vendedores").then((r) => setVendedores(r.vendedores)).catch(() => {}); }, [master]);
  const nombreVend = (id?: string) => (id ? vendedores.find((v) => v.id === id)?.nombre || id : "");
  const [filtro, setFiltro] = useState<Estado | "todos">("todos");
  const [borrar, setBorrar] = useState<Pedido | null>(null);
  const [abierto, setAbierto] = useState<string | null>(null);
  const [factura, setFactura] = useState<Pedido | null>(null);

  const [hace, setHace] = useState(0);
  const [cada, setCada] = useState(15);
  useEffect(() => { setCada(leerAuto()); }, []);
  const cambiarCada = (n: number) => { setCada(n); try { localStorage.setItem("pedidos-auto", String(n)); } catch {} };
  const ultima = useRef(0);
  const previo = useRef<Map<string, number> | null>(null);
  const cargando = useRef(false);

  // Trae los pedidos y avisa si llegó algo nuevo desde la última vez
  const cargar = useCallback(async (silencioso = false) => {
    if (cargando.current) return;
    cargando.current = true;
    try {
      const r = await api<{ pedidos: Pedido[] }>("/api/admin/pedidos");
      const antes = previo.current;
      if (antes) {
        const nuevosPed = r.pedidos.filter((p) => !antes.has(p.id));
        const conMsg = r.pedidos.filter((p) => antes.has(p.id) && (p.mensajes || []).filter((m) => m.de === "cliente").length > antes.get(p.id)!);
        if (nuevosPed.length) toast(nuevosPed.length === 1 ? `🛍️ Nuevo pedido #${nuevosPed[0].id}${nuevosPed[0].cliente.nombre ? " de " + nuevosPed[0].cliente.nombre : ""}` : `🛍️ ${nuevosPed.length} pedidos nuevos`);
        if (conMsg.length) toast(`💬 Mensaje nuevo en el pedido #${conMsg[0].id}`);
      }
      previo.current = new Map(r.pedidos.map((p) => [p.id, (p.mensajes || []).filter((m) => m.de === "cliente").length]));
      setLista(r.pedidos); ultima.current = Date.now(); setHace(0);
    } catch (e) { if (!silencioso) toast((e as Error).message, "err"); }
    finally { cargando.current = false; }
  }, [toast]);

  // Carga inicial y reloj de "actualizado hace…"
  useEffect(() => {
    cargar();
    const reloj = setInterval(() => ultima.current && setHace(Math.round((Date.now() - ultima.current) / 1000)), 1000);
    return () => clearInterval(reloj);
  }, [cargar]);
  // Auto-actualización (si está encendida): cada X s con la pestaña visible, y al volver a la pestaña
  useEffect(() => {
    if (!cada) return;
    const auto = setInterval(() => { if (document.visibilityState === "visible") cargar(true); }, cada * 1000);
    const vis = () => { if (document.visibilityState === "visible" && Date.now() - ultima.current > 5000) cargar(true); };
    document.addEventListener("visibilitychange", vis);
    return () => { clearInterval(auto); document.removeEventListener("visibilitychange", vis); };
  }, [cargar, cada]);

  // Al abrir un pedido con mensajes sin leer, quedan como leídos
  useEffect(() => {
    const p = lista?.find((x) => x.id === abierto);
    if (p && sinLeer(p) > 0) patch(p.id, { leidoTienda: (p.mensajes || []).length, leido: true } as Partial<Pedido>);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abierto, lista]);

  const byId = useMemo(() => new Map(productos.map((p) => [p.id, p])), [productos]);
  // costo real de los productos 1.1 (lo que te cobra el proveedor)
  const [costos11, setCostos11] = useState<Record<string, number>>({});
  useEffect(() => {
    if (!yo?.master) return;
    fetch("/api/admin/uno1").then((r) => (r.ok ? r.json() : null)).then((j) => j && setCostos11(Object.fromEntries((j.productos as { id: string; costo: number }[]).map((p) => ["u11-" + p.id, p.costo])))).catch(() => {});
  }, [yo?.master]);
  /** Ganancia estimada: lo que paga el cliente − costo (con mayorista si el pedido llega al mínimo) */
  const ganancia = (p: Pedido) => {
    if (!A || (p.catalogo && p.catalogo !== "tenis")) return 0; // la ganancia se calcula solo en tenis (costo del proveedor)
    const may = p.pares >= A.minimoMayorista;
    const costo = p.items.reduce((s, i) => {
      if (i.id in costos11) return s + costos11[i.id] * i.qty;
      const pr = byId.get(i.id);
      const tienda = pr?.tallas.find((t) => t.talla === i.talla)?.precio ?? pr?.precio ?? i.precio;
      return s + costoPar(tienda, A, may, i.id.startsWith("t2-") ? "t2" : "t1") * i.qty;
    }, 0);
    return p.total - costo;
  };

  const visibles = (lista || []).filter((p) => (filtro === "todos" || p.estado === filtro) && (!fcat || (p.catalogo || "tenis") === fcat) &&
    (!fvend || (fvend === "-" ? !p.vendedor : fvend === "*" ? !!p.vendedor : p.vendedor === fvend)) &&
    (!q.trim() || `${p.id} ${p.cliente.nombre} ${p.cliente.celular || ""} ${p.cliente.ciudad} ${p.items.map((i) => i.nombre).join(" ")}`.toLowerCase().includes(q.toLowerCase())));
  const activos = (lista || []).filter((p) => p.estado !== "cancelado");
  const nuevos = (lista || []).filter((p) => p.estado === "nuevo").length;
  const porLeer = (lista || []).reduce((s, p) => s + sinLeer(p), 0);

  const patch = async (id: string, body: Partial<Pedido>) => {
    const local = { ...body };
    setLista((l) => l && l.map((p) => (p.id === id ? { ...p, ...local } : p)));
    const { leidoTienda: _l, ...envio } = body; void _l;
    try { await api("/api/admin/pedidos", { id, ...envio }, "PATCH"); } catch (e) { toast((e as Error).message, "err"); cargar(); }
  };
  /** El dueño reasigna el vendedor del pedido ("" = sin vendedor) */
  const reasignar = async (id: string, vendedor: string) => {
    setLista((l) => l && l.map((p) => (p.id === id ? { ...p, vendedor: vendedor || undefined, vendedorOrigen: vendedor ? "manual" : undefined } : p)));
    try { await api("/api/admin/pedidos", { id, vendedor }, "PATCH"); toast(vendedor ? `Pedido asignado a ${nombreVend(vendedor)} ✔` : "Pedido sin vendedor ✔"); }
    catch (e) { toast((e as Error).message, "err"); cargar(); }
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
    <Page title="Pedidos" sub={master ? "Todos los pedidos que tus clientes envían desde la tienda. Sube el comprobante que te llegó por WhatsApp y calcula tu ganancia al instante." : "Los pedidos de tus catálogos. Respóndele al cliente desde cada pedido."}
      actions={
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <span className="flex items-center gap-1.5 text-xs text-neutral-500">
            {cada ? <span className="relative flex size-2"><span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" /><span className="relative inline-flex size-2 rounded-full bg-emerald-500" /></span>
              : <span className="inline-flex size-2 rounded-full bg-neutral-300" />}
            {lista === null ? "Cargando…" : hace < 3 ? "Actualizado ahora" : `Actualizado hace ${tiempo(hace)}`}
          </span>
          <label className="flex h-10 items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-2.5 text-xs font-semibold text-neutral-700" title="Cada cuánto se actualiza sola la lista de pedidos">
            Auto
            <select value={cada} onChange={(e) => cambiarCada(Number(e.target.value))} className="cursor-pointer bg-transparent font-bold outline-none" aria-label="Actualización automática">
              {OPCIONES_AUTO.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
            </select>
          </label>
          <Btn variant="ghost" onClick={() => cargar()}><RefreshCw size={16} />Actualizar</Btn>
        </div>}>
      <div className={`mb-5 grid gap-3 ${master ? "sm:grid-cols-4" : "sm:grid-cols-3"}`}>
        <Stat label={porLeer ? `Nuevos · 💬 ${porLeer} sin leer` : "Pedidos nuevos"} value={nuevos} />
        <Stat label="Pedidos activos" value={activos.length} />
        <Stat label="Ventas (activos)" value={money(activos.reduce((s, p) => s + p.total, 0))} />
        {master && <Stat label="Ganancia estimada (tenis)" value={money(activos.reduce((s, p) => s + ganancia(p), 0))} tone="green" />}
      </div>

      {master && <Card title="Importar un pedido de WhatsApp">
        <ImportPedido onResult={aCalculadora} />
      </Card>}

      <Card title="Historial" right={<label className="flex items-center gap-2 rounded-xl border border-neutral-200 px-3"><Search size={15} className="text-neutral-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar #, cliente, producto" className="h-9 w-44 outline-none" /></label>}>
        {cats.length > 1 && (
          <div className="no-scrollbar mb-2 flex gap-1.5 overflow-x-auto">
            {[{ id: "", nombre: "Todos los catálogos", icono: "🛍️" }, ...cats].map((c) => (
              <button key={c.id || "todos"} onClick={() => setFcat(c.id)} className={`shrink-0 rounded-full border px-3 py-1 text-[13px] font-semibold ${fcat === c.id ? "border-neutral-900 bg-neutral-900 text-white" : "border-neutral-200 text-neutral-600"}`}>
                {c.icono} {c.nombre} {c.id && <small className="opacity-70">{(lista || []).filter((p) => (p.catalogo || "tenis") === c.id).length}</small>}
              </button>
            ))}
          </div>
        )}
        {master && vendedores.length > 0 && (
          <label className="mb-2 flex w-fit items-center gap-2 rounded-xl border border-neutral-200 px-3 text-sm font-semibold text-neutral-700">Vendedor
            <select value={fvend} onChange={(e) => setFvend(e.target.value)} className="h-9 cursor-pointer bg-transparent font-bold outline-none" aria-label="Filtrar por vendedor">
              <option value="">Todos</option><option value="*">Con vendedor</option><option value="-">Sin vendedor</option>
              {vendedores.map((v) => <option key={v.id} value={v.id}>{v.nombre}{v.activo ? "" : " (inactivo)"} · {(lista || []).filter((p) => p.vendedor === v.id).length}</option>)}
            </select>
          </label>
        )}
        {fvend && <p className="mb-2 text-sm text-neutral-600">{visibles.length} pedido{visibles.length === 1 ? "" : "s"} · {money(visibles.filter((p) => p.estado !== "cancelado").reduce((s, p) => s + p.total, 0))} sin contar cancelados</p>}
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
                    <div className="min-w-0"><b className="font-mono">#{p.id}</b>{sinLeer(p) > 0 && <span className="ml-1.5 inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2 py-0.5 align-middle text-[11px] font-bold text-white"><MessageCircle size={11} />{sinLeer(p)}</span>}{p.premio && <span title={p.premio.descuento ? `Descuento de la ruleta: ${money(p.premio.descuento)}` : "Domicilio gratis (ruleta)"} className="ml-1.5 inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 align-middle text-[11px] font-bold text-amber-800">🎁 {p.premio.texto}</span>} {p.vendedor && <span title={p.vendedorOrigen === "manual" ? "Asignado a mano" : "Llegó por su link"} className="ml-1.5 inline-flex items-center rounded-full bg-sky-100 px-2 py-0.5 align-middle text-[11px] font-bold text-sky-800">🧑‍💼 {nombreVend(p.vendedor)}</span>} <span className="text-sm text-neutral-500">· {new Date(p.fecha).toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short" })}</span>
                      <p className="truncate text-sm">{cats.length > 1 && <span title={catDe(p)?.nombre}>{catDe(p)?.icono || "🛍️"} </span>}{p.cliente.nombre || "Cliente sin nombre"}{p.cliente.ciudad ? ` · ${p.cliente.ciudad}` : ""}</p></div>
                    <p className="truncate text-sm text-neutral-600">{p.pares} {(p.catalogo || "tenis") === "tenis" ? `par${p.pares > 1 ? "es" : ""}` : `und.`} · {p.items.map((i) => `${i.nombre} T${i.talla}`).join(", ")}</p>
                    <b>{money(p.total)}</b>
                    {master && (p.catalogo || "tenis") === "tenis" ? <span className={`text-sm font-bold ${g < 0 ? "text-red-600" : "text-emerald-600"}`}>+{money(g)}</span> : <span />}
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
                            {master && (vendedores.length > 0 || p.vendedor) && (
                              <label className="flex flex-wrap items-center gap-2 rounded-xl bg-sky-50 px-3 py-2 text-sm">
                                <b>Vendedor</b>
                                <select value={p.vendedor || ""} onChange={(e) => reasignar(p.id, e.target.value)}
                                  className="h-9 rounded-lg border border-sky-200 bg-white px-2 font-semibold outline-none" aria-label="Vendedor del pedido">
                                  <option value="">Sin vendedor</option>
                                  {vendedores.map((v) => <option key={v.id} value={v.id}>{v.nombre}{v.activo ? "" : " (inactivo)"}</option>)}
                                  {p.vendedor && !vendedores.some((v) => v.id === p.vendedor) && <option value={p.vendedor}>{p.vendedor}</option>}
                                </select>
                                <small className="text-sky-800">{p.vendedor ? (p.vendedorOrigen === "manual" ? "Asignado a mano" : "Llegó por su link") : "Asígnalo si la venta fue de un vendedor"}</small>
                              </label>
                            )}
                            <ClienteEditable p={p} guardar={(cliente) => patch(p.id, { cliente })} />
                            <MensajesPedido p={p} master={master} />
                            <ChatAdmin p={p} alEnviar={(np) => setLista((l) => l && l.map((x) => (x.id === np.id ? np : x)))} />
                            <textarea rows={2} defaultValue={p.notaInterna || ""} onBlur={(e) => e.target.value !== (p.notaInterna || "") && patch(p.id, { notaInterna: e.target.value })}
                              placeholder="Nota interna (solo tú la ves): guía de envío, pago recibido…" className={inputCls} />
                            <div className="flex flex-wrap gap-2">
                              {master && (p.catalogo || "tenis") === "tenis" && <Btn onClick={() => router.push(`/admin/calculadora?pedido=${p.id}`)}><Calculator size={16} />Calcular margen</Btn>}
                              <a href={`/pedido/${p.id}`} target="_blank" className="inline-flex items-center gap-2 rounded-xl border border-neutral-200 px-4 py-2 text-sm font-semibold hover:bg-neutral-50">Comprobante <ExternalLink size={14} /></a>
                              <Btn variant="green" onClick={() => setFactura(p)}><Receipt size={16} />Generar factura</Btn>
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
        {master && <p className="mt-3 text-xs text-neutral-500">La ganancia es estimada con tu costo actual{A ? ` (−${A.descuentoMayorista}% si el pedido tiene ${A.minimoMayorista}+ pares)` : ""}, sin envío. Para el cálculo exacto usa “Calcular margen”.</p>}
      </Card>

      <FacturaModal pedido={factura} onClose={() => setFactura(null)} />
      <ConfirmDialog open={!!borrar} title={`¿Eliminar el pedido #${borrar?.id}?`} text="Se borra del historial junto con su comprobante. No se puede deshacer."
        confirmLabel="Sí, eliminar" danger onConfirm={eliminar} onCancel={() => setBorrar(null)} />
    </Page>
  );
}

/** Conversación con el cliente dentro del pedido: lo que escribas le llega a su navegador */
function ChatAdmin({ p, alEnviar }: { p: Pedido; alEnviar: (p: Pedido) => void }) {
  const { toast } = useAdmin();
  const [txt, setTxt] = useState("");
  const [enviando, setEnviando] = useState(false);
  const fin = useRef<HTMLDivElement>(null);
  const mensajes = p.mensajes || [];
  useEffect(() => { fin.current?.scrollIntoView({ block: "nearest" }); }, [mensajes.length]);
  const enviar = async () => {
    const texto = txt.trim(); if (!texto || enviando) return;
    setEnviando(true);
    try {
      const r = await api<{ pedido: Pedido; notificados: number }>("/api/admin/pedidos/mensaje", { id: p.id, texto });
      alEnviar(r.pedido); setTxt("");
      toast(r.notificados ? "Enviado · le llegó la notificación 🔔" : "Enviado · lo verá cuando abra la tienda");
    } catch (e) { toast((e as Error).message, "err"); }
    setEnviando(false);
  };
  return (
    <div className="grid gap-2 rounded-xl border border-neutral-200 p-3">
      <div className="flex items-center justify-between gap-2">
        <b className="flex items-center gap-1.5 text-sm"><MessageCircle size={15} />Mensajes con el cliente</b>
        <span className={`flex items-center gap-1 text-[11px] font-semibold ${p.notificaciones ? "text-emerald-600" : "text-neutral-400"}`}
          title={p.notificaciones ? "Le llega una notificación al celular/PC cuando respondas" : "Verá tu respuesta como aviso la próxima vez que abra la tienda en el navegador donde pidió"}>
          {p.notificaciones ? <><BellRing size={12} />Notificaciones activas</> : <><BellOff size={12} />Sin notificaciones</>}
        </span>
      </div>
      {mensajes.length > 0 && (
        <div className="grid max-h-64 gap-1.5 overflow-y-auto rounded-lg bg-neutral-50 p-2">
          {mensajes.map((m, i) => (
            <div key={i} className={`max-w-[85%] rounded-xl px-3 py-1.5 text-sm ${m.de === "tienda" ? "justify-self-end bg-neutral-900 text-white" : "justify-self-start border border-neutral-200 bg-white"}`}>
              <p className="whitespace-pre-wrap break-words">{m.texto}</p>
              <small className={`block text-[10px] ${m.de === "tienda" ? "text-white/60" : "text-neutral-400"}`}>{m.de === "tienda" ? "Tú" : "Cliente"} · {new Date(m.fecha).toLocaleString("es-CO", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</small>
            </div>
          ))}
          <div ref={fin} />
        </div>
      )}
      <div className="flex items-end gap-2">
        <textarea rows={1} value={txt} onChange={(e) => setTxt(e.target.value)} maxLength={1000}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); enviar(); } }}
          placeholder="Responder al cliente (le llega a su navegador)…" className={inputCls + " min-h-[42px] flex-1 resize-none"} />
        <Btn onClick={enviar} disabled={!txt.trim() || enviando}>{enviando ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}Enviar</Btn>
      </div>
    </div>
  );
}

/** Datos del cliente del pedido, con botón para corregirlos */
const CAMPOS_CLI: [keyof Pedido["cliente"], string, string][] = [
  ["nombre", "Nombre", "Ej: Laura Gómez"], ["celular", "Celular (WhatsApp)", "300 123 4567"],
  ["ciudad", "Ciudad", "Ej: Popayán"], ["direccion", "Dirección y barrio", "Cra 5 #10-20, Centro"], ["nota", "Nota del cliente", "Opcional"],
];
function ClienteEditable({ p, guardar }: { p: Pedido; guardar: (c: Pedido["cliente"]) => Promise<void> }) {
  const [edit, setEdit] = useState(false);
  const [f, setF] = useState(p.cliente);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (!edit) setF(p.cliente); }, [p.cliente, edit]);
  const cel = (f.celular || "").replace(/\D/g, "").replace(/^57(?=3\d{9}$)/, "");
  const celMal = !!f.celular && !/^3\d{9}$/.test(cel);
  const ok = async () => {
    if (celMal) return;
    setBusy(true);
    try { await guardar({ ...f, celular: cel }); setEdit(false); } finally { setBusy(false); }
  };
  if (edit) return (
    <div className="grid gap-2 rounded-xl border-2 border-neutral-900 bg-white p-3 text-sm">
      <b className="text-[13px]">✏️ Editar datos del cliente</b>
      <div className="grid gap-2 sm:grid-cols-2">
        {CAMPOS_CLI.map(([k, label, ph]) => (
          <label key={k} className={`grid gap-1 text-[12px] font-semibold text-neutral-600 ${k === "direccion" || k === "nota" ? "sm:col-span-2" : ""}`}>
            {label}
            {k === "ciudad" ? (
              <CiudadPicker value={f.ciudad || ""} onChange={(v) => setF({ ...f, ciudad: v })} inputClassName={`${inputCls} py-2`} placeholder="Busca la ciudad" />
            ) : (
            <input value={f[k] || ""} placeholder={ph} inputMode={k === "celular" ? "tel" : undefined} onChange={(e) => setF({ ...f, [k]: e.target.value })}
              onKeyDown={(e) => e.key === "Enter" && ok()} className={`${inputCls} py-2 ${k === "celular" && celMal ? "border-red-400" : ""}`} />
            )}
            {k === "celular" && celMal && <small className="font-medium text-red-600">Debe ser un celular de 10 dígitos que empiece por 3</small>}
          </label>
        ))}
      </div>
      <div className="flex gap-2">
        <Btn onClick={ok} disabled={busy || celMal}><Check size={16} />{busy ? "Guardando…" : "Guardar"}</Btn>
        <Btn variant="ghost" onClick={() => setEdit(false)}><X size={16} />Cancelar</Btn>
      </div>
      <p className="text-[11.5px] text-neutral-500">También se actualiza en tu base de Clientes.</p>
    </div>
  );
  return (
    <div className="relative grid gap-1 rounded-xl bg-neutral-50 p-3 pr-24 text-sm">
      <button onClick={() => setEdit(true)} className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-neutral-600 hover:bg-neutral-200"><Pencil size={13} />Editar</button>
      <p><b>{p.cliente.nombre || "Sin nombre"}</b>{p.cliente.celular ? <> · {celularVisible(p.cliente.celular)}</> : null}</p>
      {(p.cliente.ciudad || p.cliente.direccion) && <p className="text-neutral-600">{[p.cliente.ciudad, p.cliente.direccion].filter(Boolean).join(" · ")}</p>}
      {p.cliente.nota && <p className="italic text-neutral-500">“{p.cliente.nota}”</p>}
      {!p.cliente.nombre && <button onClick={() => setEdit(true)} className="w-fit text-xs font-semibold text-amber-700 underline">Faltan datos: complétalos aquí</button>}
      {p.cliente.celular && (
        <a href={waUrl("57" + p.cliente.celular, `¡Hola ${p.cliente.nombre.split(" ")[0]}! Te escribo por tu pedido #${p.id} 👟`)} target="_blank"
          className="mt-1 inline-flex w-fit items-center gap-2 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700">Escribirle por WhatsApp</a>
      )}
    </div>
  );
}
