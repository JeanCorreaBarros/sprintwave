"use client";
import { AnimatePresence, motion, Reorder } from "motion/react";
import { GripVertical, Plus, Save, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { costoPar, useAdmin } from "@/components/admin/AdminData";
import { Btn, Card, inputCls, Page, Pill, Segmented, Switch } from "@/components/admin/ui";
import { money } from "@/lib/format";
import { aplicarPrecios, describirRegla, reglaPara, type ConfigPrecios, type ReglaPrecio } from "@/lib/pricing";
import { PoliticaEditor } from "@/components/admin/PoliticaEditor";
import { CambiosPrecio } from "@/components/admin/CambiosPrecio";

const nuevaRegla = (): ReglaPrecio => ({ id: Math.random().toString(36).slice(2, 9), activa: true, criterio: "precio", valor: 100000, tipo: "fijo", monto: 10000 });

export default function Precios() {
  const { A, productos, save, toast } = useAdmin();
  const [cfg, setCfg] = useState<ConfigPrecios | null>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => { if (A && !cfg) setCfg({ reglasPrecio: A.reglasPrecio || [], preciosProducto: A.preciosProducto || {}, politicaPromo: A.politicaPromo || { modo: "mantener" }, redondeo: A.redondeo ?? 0 }); }, [A, cfg]);

  const marcas = useMemo(() => [...new Set(productos.map((p) => p.marca))].sort(), [productos]);
  const hayT2 = productos.some((p) => p.fuente === "t2");
  const [verTienda, setVerTienda] = useState("");
  const precios = useMemo(() => {
    const m: Record<number, number> = {};
    productos.forEach((p) => (m[p.precio] = (m[p.precio] || 0) + 1));
    return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([p, n]) => [+p, n]);
  }, [productos]);
  const preview = useMemo(() => {
    if (!cfg || !A) return [];
    return productos.map((p) => {
      const r = aplicarPrecios(p, cfg);
      const costo = costoPar(p.precio, A, true, p.fuente);
      return { p, venta: r.precio, antes: r.precioAntes, delta: r.precio - p.precio, costo, margen: r.precio - costo, origen: r.desglose.origen };
    });
  }, [productos, cfg, A]);
  if (!cfg || !A) return null;
  const vista = preview.filter((x) => !verTienda || (x.p.fuente || "t1") === verTienda);
  const changed = vista.filter((x) => x.delta !== 0 || (x.antes ?? 0) !== (x.p.precioAntes ?? 0));
  const avgMargin = vista.length ? vista.reduce((a, x) => a + x.margen, 0) / vista.length : 0;
  const set = (patch: Partial<ConfigPrecios>) => setCfg({ ...cfg, ...patch });
  const setRule = (id: string, patch: Partial<ReglaPrecio>) => set({ reglasPrecio: cfg.reglasPrecio.map((r) => (r.id === id ? { ...r, ...patch } : r)) });
  const affects = (r: ReglaPrecio) => productos.filter((p) => reglaPara(p, [{ ...r, activa: true }])).length;

  const doSave = async () => {
    setSaving(true);
    try { await save(cfg); toast("Precios guardados ✔ — ya se ven en tu catálogo"); } catch (e) { toast((e as Error).message, "err"); }
    setSaving(false);
  };

  return (
    <Page title="Precios y promos" sub="Define cuánto le cobras a tu cliente. Tu costo siempre se calcula sobre el precio real de la tienda."
      actions={<Btn variant="green" onClick={doSave} disabled={saving}><Save size={16} />{saving ? "Guardando…" : "Guardar cambios"}</Btn>}>
      <div className="grid gap-5 xl:grid-cols-[1.1fr_1fr]">
        <div>
          <CambiosPrecio />
          <Card title="🏷️ Descuentos que vienen de la tienda" right={<Pill tone="amber">{productos.filter((p) => p.precioAntes).length} en promo</Pill>}>
            <PoliticaEditor value={cfg.politicaPromo} onChange={(politicaPromo) => set({ politicaPromo })} />
            <p className="mt-3 text-[12.5px] text-neutral-500">Puedes cambiar esto para un producto específico en <b>Productos → Editar precio</b>.</p>
          </Card>

          <Card title="📈 Reglas de aumento" right={<Btn variant="ghost" onClick={() => set({ reglasPrecio: [...cfg.reglasPrecio, nuevaRegla()] })}><Plus size={16} />Agregar regla</Btn>}>
            {!cfg.reglasPrecio.length && <p className="py-3 text-sm text-neutral-500">Sin reglas: vendes al precio de la tienda. Ejemplo: &quot;Precio igual a $100.000 → +$10.000&quot;.</p>}
            {precios.length > 0 && !cfg.reglasPrecio.length && (
              <div className="mb-3 flex flex-wrap gap-1.5">
                <span className="text-xs text-neutral-500">Precios más comunes:</span>
                {precios.map(([pr, n]) => (
                  <button key={pr} onClick={() => set({ reglasPrecio: [...cfg.reglasPrecio, { ...nuevaRegla(), valor: pr }] })}
                    className="rounded-full border border-neutral-200 px-2.5 py-0.5 text-xs font-semibold hover:bg-neutral-50">{money(pr)} <span className="text-neutral-400">({n})</span></button>
                ))}
              </div>
            )}
            <Reorder.Group axis="y" values={cfg.reglasPrecio} onReorder={(reglasPrecio) => set({ reglasPrecio })} className="grid gap-2.5">
              <AnimatePresence initial={false}>
                {cfg.reglasPrecio.map((r) => (
                  <Reorder.Item key={r.id} value={r} initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 40 }}
                    className={`rounded-xl border p-3 ${r.activa ? "border-neutral-200 bg-white" : "border-dashed border-neutral-200 bg-neutral-50 opacity-70"}`}>
                    <div className="flex flex-wrap items-center gap-2">
                      <GripVertical size={16} className="cursor-grab text-neutral-400" />
                      <select value={r.criterio} onChange={(e) => setRule(r.id, { criterio: e.target.value as ReglaPrecio["criterio"] })} className={`${inputCls} !w-auto`}>
                        <option value="precio">Precio igual a</option><option value="rango">Precio entre</option><option value="marca">Marca</option><option value="todos">Todos los productos</option>
                      </select>
                      {(r.criterio === "precio" || r.criterio === "rango") && <input type="number" step={1000} value={r.valor ?? ""} onChange={(e) => setRule(r.id, { valor: +e.target.value })} className={`${inputCls} !w-32`} />}
                      {r.criterio === "rango" && <><span className="text-sm">y</span><input type="number" step={1000} value={r.hasta ?? ""} onChange={(e) => setRule(r.id, { hasta: +e.target.value })} className={`${inputCls} !w-32`} /></>}
                      {r.criterio === "marca" && <select value={r.marca || ""} onChange={(e) => setRule(r.id, { marca: e.target.value })} className={`${inputCls} !w-auto`}><option value="">Elige…</option>{marcas.map((m) => <option key={m}>{m}</option>)}</select>}
                      {hayT2 && (
                        <select value={r.fuente || ""} onChange={(e) => setRule(r.id, { fuente: (e.target.value || undefined) as ReglaPrecio["fuente"] })} className={`${inputCls} !w-auto`} title="¿A qué tienda proveedora aplica?">
                          <option value="">de las dos tiendas</option><option value="t1">solo Tienda 1</option><option value="t2">solo Tienda 2</option>
                        </select>
                      )}
                      <span className="font-bold">→</span>
                      <input type="number" step={r.tipo === "pct" ? 1 : 1000} value={r.monto} onChange={(e) => setRule(r.id, { monto: +e.target.value })} className={`${inputCls} !w-28`} />
                      <Segmented id={"t" + r.id} value={r.tipo} onChange={(tipo) => setRule(r.id, { tipo })} options={[["fijo", "$"], ["pct", "%"]]} />
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-2 pl-6">
                      <span className="text-xs text-neutral-500">{describirRegla(r)} · afecta <b>{affects(r)}</b> productos</span>
                      <div className="flex items-center gap-3">
                        <Switch on={r.activa} onChange={(activa) => setRule(r.id, { activa })} />
                        <button onClick={() => set({ reglasPrecio: cfg.reglasPrecio.filter((x) => x.id !== r.id) })} aria-label="Borrar regla" className="text-neutral-400 hover:text-red-600"><Trash2 size={16} /></button>
                      </div>
                    </div>
                  </Reorder.Item>
                ))}
              </AnimatePresence>
            </Reorder.Group>
            {cfg.reglasPrecio.length > 1 && <p className="mt-3 text-[12px] text-neutral-500">Si un producto cumple varias reglas, gana la de más abajo. Arrastra para reordenar. Los ajustes por producto siempre mandan sobre las reglas.</p>}
          </Card>

          <Card title="🔢 Redondeo">
            <Segmented id="red" value={String(cfg.redondeo)} onChange={(v) => set({ redondeo: +v })} options={[["0", "Sin redondear"], ["100", "A cientos"], ["1000", "A miles"], ["5000", "A 5 mil"]]} />
          </Card>
        </div>

        <div>
          <Card title="👀 Vista previa" right={<Pill tone={changed.length ? "blue" : "gray"}>{changed.length} con cambios</Pill>}>
            {hayT2 && <div className="mb-3"><Segmented id="vt" value={verTienda} onChange={setVerTienda} options={[["", "Las dos"], ["t1", "Tienda 1"], ["t2", "Tienda 2"]]} /></div>}
            <div className="mb-3 grid grid-cols-2 gap-2 text-sm">
              <div className="rounded-xl bg-neutral-50 p-3"><span className="text-xs text-neutral-500">Margen promedio por par (6+ pares)</span><b className="block text-lg text-emerald-600">{money(avgMargin)}</b></div>
              <div className="rounded-xl bg-neutral-50 p-3"><span className="text-xs text-neutral-500">Productos con aumento</span><b className="block text-lg">{vista.filter((x) => x.delta > 0).length}</b></div>
            </div>
            <div className="max-h-[60vh] overflow-auto rounded-xl border border-neutral-100">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-white text-left text-[11px] uppercase tracking-wider text-neutral-500"><tr><th className="p-2">Producto</th><th className="p-2 text-right">Tienda</th><th className="p-2 text-right">Cliente</th><th className="p-2 text-right">Margen</th></tr></thead>
                <tbody>
                  {(changed.length ? changed : vista).slice(0, 80).map((x) => (
                    <tr key={x.p.id} className="border-t border-neutral-100">
                      <td className="p-2"><div className="max-w-[180px] truncate font-semibold">{x.p.nombre}</div><div className="text-[11px] text-neutral-500">{x.origen}</div></td>
                      <td className="p-2 text-right text-neutral-500">{money(x.p.precio)}{x.p.precioAntes && <s className="block text-[11px]">{money(x.p.precioAntes)}</s>}</td>
                      <td className="p-2 text-right font-bold">
                        <motion.span key={x.venta} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="inline-block">{money(x.venta)}</motion.span>
                        {x.antes && <s className="block text-[11px] font-normal text-neutral-400">{money(x.antes)}</s>}
                        {x.delta !== 0 && <span className={`block text-[11px] ${x.delta > 0 ? "text-emerald-600" : "text-red-600"}`}>{x.delta > 0 ? "+" : ""}{money(x.delta)}</span>}
                      </td>
                      <td className={`p-2 text-right font-semibold ${x.margen < 0 ? "text-red-600" : "text-emerald-600"}`}>{money(x.margen)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-[11.5px] text-neutral-500">Margen = precio cliente − tu costo con −{A.descuentoMayorista}% mayorista{hayT2 ? ` (Tienda 2: −${A.descuentoMayorista2 || 0}%)` : ""}. Los cambios se aplican al guardar.</p>
          </Card>
        </div>
      </div>
    </Page>
  );
}
