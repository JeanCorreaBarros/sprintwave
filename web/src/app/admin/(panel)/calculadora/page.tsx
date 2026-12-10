"use client";
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from "motion/react";
import { ClipboardPaste, Copy, ExternalLink, Plus, Receipt, Search, Trash2, TriangleAlert, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { costoPar, useAdmin } from "@/components/admin/AdminData";
import { cargarPedido, ImportPedido, type ResultadoImport } from "@/components/admin/ImportPedido";
import { Btn, Card, Field, inputCls, Page, Pill, Segmented } from "@/components/admin/ui";
import { money } from "@/lib/format";
import { aplicarPrecios } from "@/lib/pricing";
import type { ProductoPrivado } from "@/lib/types";

type Linea = { k: string; id: string; talla: string; qty: number; precio: number; desc: number };

function Num({ v, className }: { v: number; className?: string }) {
  const mv = useMotionValue(v);
  const t = useTransform(mv, (x) => money(x));
  useEffect(() => { const c = animate(mv, v, { duration: 0.5, ease: "easeOut" }); return () => c.stop(); }, [v, mv]);
  return <motion.span className={className}>{t}</motion.span>;
}

export default function Calculadora() {
  const { A, productos, toast } = useAdmin();
  const [lineas, setLineas] = useState<Linea[]>([]);
  const [q, setQ] = useState("");
  const [mayor, setMayor] = useState<"auto" | "si" | "no">("auto");
  const [envioCosto, setEnvioCosto] = useState(0);
  const [envioCobro, setEnvioCobro] = useState(0);
  const [paste, setPaste] = useState(false);
  const [origen, setOrigen] = useState<{ id: string; cliente?: string } | null>(null);
  const [avisos, setAvisos] = useState<string[]>([]);
  const importRef = useRef<(r: ResultadoImport) => void>(() => {});
  const listo = !!A && productos.length > 0;
  useEffect(() => { if (A) { setEnvioCosto(A.costoEnvio); setEnvioCobro(A.cobroEnvio); } }, [A]);
  // Llega desde "Pedidos": ?pedido=ID o un pedido leído con IA guardado en sessionStorage
  useEffect(() => {
    if (!listo) return;
    const sp = new URLSearchParams(location.search);
    const id = sp.get("pedido");
    const guardado = sessionStorage.getItem("calc-import");
    if (guardado) { sessionStorage.removeItem("calc-import"); try { importRef.current(JSON.parse(guardado)); } catch {} }
    else if (id) cargarPedido(id).then((r) => importRef.current(r)).catch((e) => toast(e.message, "err"));
    if (id || guardado) history.replaceState(null, "", location.pathname);
  }, [listo, toast]);

  const byId = useMemo(() => Object.fromEntries(productos.map((p) => [p.id, p])), [productos]);
  const priced = useMemo(() => (A ? Object.fromEntries(productos.map((p) => [p.id, aplicarPrecios(p, A)])) : {}), [productos, A]);
  const results = useMemo(() => {
    if (!q.trim()) return [];
    const w = q.toLowerCase().split(/\s+/);
    return productos.filter((p) => p.disponible && w.every((x) => (p.nombre + " " + p.marca).toLowerCase().includes(x))).slice(0, 8);
  }, [q, productos]);
  if (!A) return null;

  const precioCliente = (id: string, talla: string) => priced[id]?.tallas.find((t) => t.talla === talla)?.precio ?? priced[id]?.precio ?? 0;
  const precioTienda = (id: string, talla: string) => byId[id]?.tallas.find((t) => t.talla === talla)?.precio ?? byId[id]?.precio ?? 0;
  const addLine = (p: ProductoPrivado, talla?: string, qty = 1) => {
    const t = talla || p.tallas.find((x) => x.stock > 0)?.talla || p.tallas[0]?.talla || "";
    setLineas((l) => [...l, { k: Math.random().toString(36).slice(2), id: p.id, talla: t, qty, precio: precioCliente(p.id, t), desc: 0 }]);
    setQ("");
  };
  const upd = (k: string, patch: Partial<Linea>) => setLineas((l) => l.map((x) => (x.k === k ? { ...x, ...patch } : x)));

  const pares = lineas.reduce((a, l) => a + l.qty, 0);
  const aplicaMayor = mayor === "si" || (mayor === "auto" && pares >= A.minimoMayorista);
  const calc = lineas.map((l) => {
    const venta = Math.round(l.precio * (1 - l.desc / 100));
    const costo = costoPar(precioTienda(l.id, l.talla), A, aplicaMayor, l.id.startsWith("t2-") ? "t2" : "t1");
    return { ...l, p: byId[l.id], venta, costo, ganancia: (venta - costo) * l.qty };
  });
  const bruto = calc.reduce((a, l) => a + l.precio * l.qty, 0);
  const ventas = calc.reduce((a, l) => a + l.venta * l.qty, 0);
  const costos = calc.reduce((a, l) => a + l.costo * l.qty, 0);
  const totalCliente = ventas + envioCobro;
  const ganancia = totalCliente - costos - envioCosto;
  const margenPct = totalCliente ? (ganancia / totalCliente) * 100 : 0;
  const faltan = Math.max(A.minimoMayorista - pares, 0);

  const importar = (r: ResultadoImport) => {
    const nuevas: Linea[] = [];
    for (const l of r.lineas) {
      const p = byId[l.id]; if (!p) continue;
      const talla = p.tallas.some((t) => t.talla === l.talla) ? l.talla : p.tallas.find((x) => x.stock > 0)?.talla || p.tallas[0]?.talla || "";
      nuevas.push({ k: Math.random().toString(36).slice(2), id: p.id, talla, qty: l.qty, precio: l.precio ?? precioCliente(p.id, talla), desc: 0 });
    }
    setLineas(r.pedidoId ? nuevas : (x) => [...x, ...nuevas]);
    setOrigen(r.pedidoId ? { id: r.pedidoId, cliente: r.cliente } : origen);
    setAvisos(r.avisos || []);
    setPaste(false);
    toast(`${nuevas.length} producto(s) cargados${r.pedidoId ? ` del pedido #${r.pedidoId}` : ""} ✔`);
  };
  importRef.current = importar;
  const resumenCliente = () => {
    const txt = `🧾 *Tu pedido*\n\n` + calc.map((l, i) => `${i + 1}. ${l.p?.nombre} — Talla ${l.talla} x${l.qty}: ${money(l.venta * l.qty)}${l.desc ? ` (−${l.desc}%)` : ""}`).join("\n")
      + (envioCobro ? `\n🚚 Envío: ${money(envioCobro)}` : "\n🚚 Envío: gratis") + `\n\n💰 *Total a pagar: ${money(totalCliente)}*`;
    navigator.clipboard.writeText(txt).then(() => toast("Resumen para el cliente copiado ✔"));
  };

  return (
    <Page title="Calculadora de pedido" sub="Arma el pedido de un cliente y mira tu ganancia real según descuentos y envío. Solo tú lo ves."
      actions={<div className="flex gap-2"><Btn variant="ghost" onClick={() => setPaste(!paste)}><ClipboardPaste size={16} />Importar pedido</Btn>{lineas.length > 0 && <Btn variant="ghost" onClick={resumenCliente}><Copy size={16} />Copiar resumen al cliente</Btn>}</div>}>
      <AnimatePresence>
        {paste && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <Card title="Importar el pedido que te mandó el cliente"><ImportPedido compact onResult={importar} /></Card>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {origen && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm">
            <Receipt size={18} className="text-emerald-700" />
            <span>Calculando el pedido <b>#{origen.id}</b>{origen.cliente ? <> de <b>{origen.cliente}</b></> : null}</span>
            <a href={`/pedido/${origen.id}`} target="_blank" className="ml-auto inline-flex items-center gap-1 font-semibold text-emerald-800 underline">Ver comprobante <ExternalLink size={13} /></a>
            <button aria-label="Quitar" onClick={() => setOrigen(null)} className="text-emerald-700"><X size={16} /></button>
          </motion.div>
        )}
        {avisos.length > 0 && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <div className="flex items-center gap-2 font-semibold"><TriangleAlert size={16} />La IA leyó el pedido; confirma estos puntos:<button aria-label="Cerrar" onClick={() => setAvisos([])} className="ml-auto"><X size={16} /></button></div>
            <ul className="mt-1 list-disc pl-6">{avisos.map((a) => <li key={a}>{a}</li>)}</ul>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <div>
          <Card title="Productos del pedido" right={<Pill tone={aplicaMayor ? "green" : "amber"}>{pares} pares · {aplicaMayor ? `−${A.descuentoMayorista}% mayorista ✓` : `faltan ${faltan} para mayorista`}</Pill>}>
            <div className="relative mb-3">
              <label className="flex items-center gap-2 rounded-xl border border-neutral-200 px-3 focus-within:border-neutral-900"><Search size={16} className="text-neutral-400" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar producto para agregar…" className="h-11 flex-1 outline-none" /></label>
              <AnimatePresence>
                {results.length > 0 && (
                  <motion.ul initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="absolute inset-x-0 top-12 z-20 overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
                    {results.map((p) => (
                      <li key={p.id}><button onClick={() => addLine(p)} className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-neutral-50">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={p.imagenes[0]} alt="" className="size-9 rounded-lg object-cover" />
                        <span className="flex-1 text-sm font-semibold">{p.nombre}<small className="block font-normal text-neutral-500">{p.marca}</small></span>
                        <span className="text-sm font-bold">{money(priced[p.id]?.precio ?? p.precio)}</span><Plus size={16} />
                      </button></li>
                    ))}
                  </motion.ul>
                )}
              </AnimatePresence>
            </div>

            {!lineas.length && <p className="py-8 text-center text-sm text-neutral-500">Busca productos arriba o importa el pedido del cliente (comprobante, link o captura).</p>}
            <div className="grid gap-2">
              <AnimatePresence initial={false}>
                {calc.map((l) => (
                  <motion.div key={l.k} layout initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 40 }}
                    className="flex flex-wrap items-end gap-3 rounded-xl border border-neutral-200 p-3">
                    <div className="flex min-w-[220px] flex-1 items-center gap-2.5 self-center">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={l.p?.imagenes[0]} alt="" className="size-11 rounded-lg object-cover" />
                      <div className="min-w-0"><b className="block truncate text-sm">{l.p?.nombre}</b><span className="text-xs text-neutral-500">tienda {money(precioTienda(l.id, l.talla))} · costo {money(l.costo)}</span></div>
                    </div>
                    <Field label="Talla"><select className={`${inputCls} !w-24 !py-1.5`} value={l.talla} onChange={(e) => upd(l.k, { talla: e.target.value, precio: precioCliente(l.id, e.target.value) })}>
                      {l.p?.tallas.map((t) => <option key={t.talla} value={t.talla} disabled={t.stock <= 0}>{t.talla}{t.stock <= 0 ? " (agotada)" : ""}</option>)}</select></Field>
                    <Field label="Cant."><input type="number" min={1} className={`${inputCls} !w-16 !py-1.5`} value={l.qty} onChange={(e) => upd(l.k, { qty: Math.max(1, +e.target.value) })} /></Field>
                    <Field label="Precio"><input type="number" step={1000} className={`${inputCls} !w-28 !py-1.5`} value={l.precio} onChange={(e) => upd(l.k, { precio: +e.target.value })} /></Field>
                    <Field label={`Desc. ${l.desc}%`}><input type="range" min={0} max={40} value={l.desc} onChange={(e) => upd(l.k, { desc: +e.target.value })} className="w-24 accent-neutral-900" /></Field>
                    <div className="ml-auto flex flex-col items-end gap-0.5">
                      <span className="text-xs text-neutral-500">ganas</span>
                      <b className={l.ganancia < 0 ? "text-red-600" : "text-emerald-600"}><Num v={l.ganancia} /></b>
                      <button aria-label="Quitar" onClick={() => setLineas((x) => x.filter((y) => y.k !== l.k))} className="text-neutral-400 hover:text-red-600"><Trash2 size={15} /></button>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
            {lineas.length > 1 && (
              <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl bg-neutral-50 p-3 text-sm">
                <span className="font-semibold">Mismo descuento a todo:</span>
                {[0, 5, 10, 15, 20].map((d) => <button key={d} onClick={() => setLineas((x) => x.map((y) => ({ ...y, desc: d })))} className="rounded-full border border-neutral-200 bg-white px-3 py-1 font-semibold hover:bg-neutral-100">{d}%</button>)}
              </div>
            )}
          </Card>

          <Card title="Opciones">
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Descuento mayorista"><Segmented id="may" value={mayor} onChange={setMayor} options={[["auto", "Automático"], ["si", "Sí"], ["no", "No"]]} /></Field>
              <Field label="Envío: te cuesta"><input type="number" step={1000} className={inputCls} value={envioCosto} onChange={(e) => setEnvioCosto(+e.target.value)} /></Field>
              <Field label="Envío: le cobras"><input type="number" step={1000} className={inputCls} value={envioCobro} onChange={(e) => setEnvioCobro(+e.target.value)} /></Field>
            </div>
            <p className="mt-2 text-xs text-neutral-500">&quot;Sí&quot; sirve cuando juntas pedidos de varios clientes para llegar a {A.minimoMayorista} pares.</p>
          </Card>
        </div>

        <div className="xl:sticky xl:top-6 xl:self-start">
          <motion.div layout className="rounded-3xl bg-neutral-950 p-6 text-white shadow-xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-white/50">Tu ganancia en este pedido</p>
            <Num v={ganancia} className={`mt-1 block font-display text-5xl font-extrabold ${ganancia < 0 ? "text-red-400" : "text-emerald-400"}`} />
            <div className="mt-2 flex items-center gap-2">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
                <motion.div className={`h-full rounded-full ${margenPct < 10 ? "bg-red-400" : margenPct < 20 ? "bg-amber-400" : "bg-emerald-400"}`} animate={{ width: `${Math.min(Math.max(margenPct, 0), 50) * 2}%` }} />
              </div>
              <b className="text-sm">{margenPct.toFixed(1)}%</b>
            </div>
            <dl className="mt-5 grid gap-2 text-sm">
              {[
                ["Precio de lista", bruto, ""],
                ["Descuentos que das", ventas - bruto, "text-amber-300"],
                ["Envío que cobras", envioCobro, ""],
                ["Cliente paga", totalCliente, "font-bold text-white"],
                ["Costo productos" + (aplicaMayor ? ` (−${A.descuentoMayorista}%)` : ""), -costos, "text-white/70"],
                ["Costo de envío", -envioCosto, "text-white/70"],
              ].map(([l, v, c]) => (
                <div key={l as string} className={`flex justify-between border-b border-white/10 pb-2 ${c}`}><dt>{l}</dt><dd><Num v={v as number} /></dd></div>
              ))}
            </dl>
            {!aplicaMayor && pares > 0 && faltan > 0 && (
              <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-4 rounded-xl bg-amber-400/10 p-3 text-xs text-amber-200">
                💡 Con {faltan} par{faltan > 1 ? "es" : ""} más llegas al −{A.descuentoMayorista}% mayorista y tu costo baja {money(Math.round(calc.reduce((a, l) => a + precioTienda(l.id, l.talla) * l.qty, 0) * A.descuentoMayorista / 100))}.
              </motion.p>
            )}
          </motion.div>
        </div>
      </div>
    </Page>
  );
}
