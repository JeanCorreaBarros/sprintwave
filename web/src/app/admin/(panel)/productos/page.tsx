"use client";
import { ExternalLink, Pencil, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { costoPar, useAdmin } from "@/components/admin/AdminData";
import { ProductPriceEditor } from "@/components/admin/ProductPriceEditor";
import { Card, inputCls, Page, Pill, Switch } from "@/components/admin/ui";
import { money } from "@/lib/format";
import { aplicarPrecios } from "@/lib/pricing";
import type { Genero, ProductoPrivado } from "@/lib/types";
import { generoAuto } from "@/lib/genero";

const NOMBRE_GEN: Record<Genero, string> = { mujer: "Mujer", hombre: "Hombre", unisex: "Unisex" };

export default function Productos() {
  const { A, productos, save, toast } = useAdmin();
  const [q, setQ] = useState("");
  const [brand, setBrand] = useState("");
  const [filter, setFilter] = useState("");
  const [gen, setGen] = useState("");
  const [tienda, setTienda] = useState("");
  const [limit, setLimit] = useState(60);
  const [edit, setEdit] = useState<ProductoPrivado | null>(null);
  const deTienda = useMemo(() => productos.filter((p) => !tienda || (p.fuente || "t1") === tienda), [productos, tienda]);
  const marcas = useMemo(() => {
    const n: Record<string, number> = {};
    deTienda.forEach((p) => (n[p.marca] = (n[p.marca] || 0) + 1));
    return Object.entries(n).sort((a, b) => a[0].localeCompare(b[0]));
  }, [deTienda]);
  const hayT2 = productos.some((p) => p.fuente === "t2");
  const rows = useMemo(() => {
    if (!A) return [];
    const hidden = new Set(A.ocultos);
    return deTienda.map((p) => {
      const r = aplicarPrecios(p, A);
      const manual = A.generos?.[p.id];
      return { p, r, hidden: hidden.has(p.id), custom: !!A.preciosProducto?.[p.id], costo: costoPar(p.precio, A, true, p.fuente), manual, genero: manual || generoAuto(p) };
    }).filter(({ p, hidden, custom, genero }) => (!gen || genero === gen) &&
      (!q || (p.nombre + " " + p.marca).toLowerCase().includes(q.toLowerCase())) && (!brand || p.marca === brand) &&
      (!filter || (filter === "stock" && p.disponible) || (filter === "out" && !p.disponible) || (filter === "promo" && p.precioAntes) || (filter === "hidden" && hidden) || (filter === "custom" && custom)));
  }, [deTienda, A, q, brand, filter, gen]);
  if (!A) return null;

  const toggle = async (id: string, visible: boolean) => {
    const s = new Set(A.ocultos);
    if (visible) s.delete(id); else s.add(id);
    await save({ ocultos: [...s] });
    toast(visible ? "Visible en el catálogo" : "Oculto del catálogo");
  };
  // mostrar u ocultar de una vez todos los productos que se ven con los filtros de arriba
  const todos = async (visible: boolean) => {
    const s = new Set(A.ocultos);
    rows.forEach(({ p }) => (visible ? s.delete(p.id) : s.add(p.id)));
    await save({ ocultos: [...s] });
    toast(`${rows.length} producto(s) ${visible ? "visibles" : "ocultos"}`);
  };
  const t2Apagada = A.fuente2Activa !== true;
  // "" = automático (por descripción y tallas)
  const cambiarGenero = async (id: string, g: string) => {
    const m = { ...(A.generos || {}) };
    if (g) m[id] = g as Genero; else delete m[id];
    await save({ generos: m });
    toast(g ? `Marcado como ${NOMBRE_GEN[g as Genero]}` : "Género automático");
  };

  return (
    <Page title="Productos" sub={`Costo = precio de la tienda −${A.descuentoMayorista}% (desde ${A.minimoMayorista} pares). Solo tú ves esta pantalla.`}>
      <Card>
        <div className="mb-3 flex flex-wrap gap-2">
          <label className="flex min-w-[220px] flex-1 items-center gap-2 rounded-xl border border-neutral-200 px-3"><Search size={16} className="text-neutral-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar…" className="h-10 flex-1 outline-none" /></label>
          {hayT2 && (
            <select value={tienda} onChange={(e) => { setTienda(e.target.value); setBrand(""); }} className={`${inputCls} !w-auto`}>
              <option value="">Las dos tiendas</option><option value="t1">Tienda 1</option><option value="t2">Tienda 2{t2Apagada ? " (apagada)" : ""}</option>
            </select>
          )}
          <select value={brand} onChange={(e) => setBrand(e.target.value)} className={`${inputCls} !w-auto`}><option value="">Todas las marcas</option>{marcas.map(([m, n]) => <option key={m} value={m}>{m} ({n})</option>)}</select>
          <select value={filter} onChange={(e) => setFilter(e.target.value)} className={`${inputCls} !w-auto`}>
            <option value="">Todos</option><option value="stock">Con stock</option><option value="out">Agotados</option><option value="promo">Promo de la tienda</option><option value="custom">Con precio personalizado</option><option value="hidden">Ocultos</option>
          </select>
          <select value={gen} onChange={(e) => setGen(e.target.value)} className={`${inputCls} !w-auto`}>
            <option value="">Mujer, hombre y unisex</option><option value="mujer">Mujer</option><option value="hombre">Hombre</option><option value="unisex">Unisex</option>
          </select>
          <span className="self-center text-sm text-neutral-500">{rows.length} productos</span>
        </div>
        {rows.length > 0 && (
          <div className="mb-3 flex flex-wrap items-center gap-2 text-[13px]">
            <span className="text-neutral-500">Con estos filtros:</span>
            <button onClick={() => todos(true)} className="rounded-lg border border-neutral-200 px-2.5 py-1 font-semibold hover:bg-neutral-50">Mostrar los {rows.length}</button>
            <button onClick={() => todos(false)} className="rounded-lg border border-neutral-200 px-2.5 py-1 font-semibold hover:bg-neutral-50">Ocultar los {rows.length}</button>
            {tienda === "t2" && t2Apagada && <span className="font-medium text-amber-700">La Tienda 2 está apagada: nada de esto se ve hasta que la prendas en el Inicio del panel.</span>}
          </div>
        )}
        <div className="overflow-auto rounded-xl border border-neutral-100">
          <table className="w-full min-w-[900px] text-sm">
            <thead className="sticky top-0 z-10 bg-white text-left text-[11px] uppercase tracking-wider text-neutral-500">
              <tr><th className="p-2.5" /><th className="p-2.5">Producto</th><th className="p-2.5">Tallas (stock)</th><th className="p-2.5" title="Para el filtro Mujer / Hombre / Unisex de la tienda">Género</th><th className="p-2.5 text-right">Tienda</th><th className="p-2.5 text-right">Tu precio</th><th className="p-2.5 text-right">Tu costo</th><th className="p-2.5 text-right">Margen</th><th className="p-2.5">Visible</th><th /></tr>
            </thead>
            <tbody>
              {rows.slice(0, limit).map(({ p, r, hidden, custom, costo, manual, genero }) => (
                <tr key={p.id} className={`border-t border-neutral-100 transition-colors hover:bg-neutral-50 ${hidden ? "opacity-50" : ""}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <td className="p-2.5"><img src={p.imagenes[0]} alt="" loading="lazy" className="size-12 rounded-lg object-cover" /></td>
                  <td className="p-2.5">
                    <div className="font-semibold">{p.nombre}</div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1 text-xs text-neutral-500">{p.marca}
                      {!p.disponible && <Pill tone="red">Agotado</Pill>}
                      {p.precioAntes && <Pill tone="amber">Promo tienda</Pill>}
                      {custom && <Pill tone="blue">Precio propio</Pill>}
                      {hayT2 && <Pill tone={p.fuente === "t2" ? "blue" : "gray"}>Tienda {p.fuente === "t2" ? 2 : 1}</Pill>}
                      <a href={p.url} target="_blank" rel="noopener" className="inline-flex items-center gap-0.5 hover:text-neutral-900">proveedor <ExternalLink size={11} /></a>
                    </div>
                  </td>
                  <td className="p-2.5"><div className="flex max-w-[230px] flex-wrap gap-0.5">{p.tallas.map((t) => (
                    <span key={t.talla} title={`${t.stock} en stock`} className={`rounded px-1 text-[11px] font-semibold ${t.stock > 0 ? "bg-neutral-100" : "text-neutral-300 line-through"}`}>{t.talla}{t.stock > 0 && <sup className="text-neutral-400">{t.stock}</sup>}</span>))}</div></td>
                  <td className="p-2.5">
                    <select value={manual || ""} onChange={(e) => cambiarGenero(p.id, e.target.value)} className={`rounded-lg border px-1.5 py-1 text-xs font-semibold ${manual ? "border-neutral-900" : "border-neutral-200 text-neutral-500"}`}>
                      <option value="">Auto: {NOMBRE_GEN[generoAuto(p)]}</option>
                      {(Object.keys(NOMBRE_GEN) as Genero[]).map((g) => <option key={g} value={g}>{NOMBRE_GEN[g]}</option>)}
                    </select>
                    {!manual && <span className="sr-only">{genero}</span>}
                  </td>
                  <td className="p-2.5 text-right text-neutral-500">{money(p.precio)}{p.precioAntes && <s className="block text-[11px]">{money(p.precioAntes)}</s>}</td>
                  <td className="p-2.5 text-right font-bold">{money(r.precio)}{r.precioAntes && <s className="block text-[11px] font-normal text-neutral-400">{money(r.precioAntes)}</s>}</td>
                  <td className="p-2.5 text-right font-semibold text-neutral-600">{money(costo)}</td>
                  <td className={`p-2.5 text-right font-bold ${r.precio - costo < 0 ? "text-red-600" : "text-emerald-600"}`}>{money(r.precio - costo)}</td>
                  <td className="p-2.5"><Switch on={!hidden} onChange={(v) => toggle(p.id, v)} /></td>
                  <td className="p-2.5"><button onClick={() => setEdit(p)} className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-2.5 py-1.5 text-xs font-semibold hover:bg-neutral-100"><Pencil size={13} />Precio</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {rows.length > limit && <button onClick={() => setLimit(limit + 60)} className="mx-auto mt-3 block text-sm font-semibold underline">Ver más ({rows.length - limit})</button>}
      </Card>
      <ProductPriceEditor p={edit} onClose={() => setEdit(null)} />
    </Page>
  );
}
