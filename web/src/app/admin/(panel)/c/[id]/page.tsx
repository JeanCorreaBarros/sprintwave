"use client";
import { AnimatePresence, motion, Reorder } from "motion/react";
import { ChevronLeft, ChevronRight, ExternalLink, ImagePlus, Loader2, Pencil, Plus, Scissors, Search, Trash2, X } from "lucide-react";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api, useAdmin } from "@/components/admin/AdminData";
import { Etiquetas } from "@/components/admin/Etiquetas";
import { Btn, Card, Field, inputCls, Page, Pill, Segmented, Stat, Switch } from "@/components/admin/ui";
import { ConfirmDialog, Modal } from "@/components/ui/Modal";
import { comprimir } from "@/lib/fotos";
import { money } from "@/lib/format";
import type { Catalogo, EstiloCatalogo, ProductoManual } from "@/lib/types";

type Form = Omit<ProductoManual, "id" | "creado" | "actualizado" | "autor"> & { id?: string };
const VACIO: Form = { nombre: "", marca: "", categoria: "", descripcion: "", precio: 0, precioAntes: null, tallas: [], imagenes: [], activo: true };
const stockTotal = (p: { tallas: { stock: number }[] }) => p.tallas.reduce((a, t) => a + t.stock, 0);

async function subir(cat: string, blob: Blob) {
  const fd = new FormData();
  fd.append("foto", blob, blob.type === "image/png" ? "foto.png" : "foto.webp");
  return (await api<{ url: string }>(`/api/admin/catalogos/${cat}/fotos`, fd)).url;
}

export default function PanelCatalogo() {
  const { id } = useParams<{ id: string }>();
  const { toast, recargarYo } = useAdmin();
  const [cat, setCat] = useState<Catalogo | null>(null);
  const [productos, setProductos] = useState<ProductoManual[] | null>(null);
  const [tab, setTab] = useState<"productos" | "ajustes">("productos");
  const [q, setQ] = useState("");
  const [fcat, setFcat] = useState("");
  const [form, setForm] = useState<Form | null>(null);
  const [borrar, setBorrar] = useState<ProductoManual | null>(null);

  const cargar = useCallback(async () => {
    try {
      const [c, p] = await Promise.all([
        api<{ catalogos: Catalogo[] }>("/api/admin/catalogos"),
        api<{ productos: ProductoManual[] }>(`/api/admin/catalogos/${id}/productos`),
      ]);
      setCat(c.catalogos.find((x) => x.id === id) || null); setProductos(p.productos);
    } catch (e) { toast((e as Error).message, "err"); }
  }, [id, toast]);
  useEffect(() => { cargar(); }, [cargar]);

  const visibles = useMemo(() => (productos || []).filter((p) => (!fcat || p.categoria === fcat) &&
    (!q.trim() || `${p.nombre} ${p.marca} ${p.categoria}`.toLowerCase().includes(q.toLowerCase()))), [productos, q, fcat]);
  const marcas = useMemo(() => [...new Set((productos || []).map((p) => p.marca).filter(Boolean))].sort(), [productos]);

  const guardarProducto = async (f: Form) => {
    const r = await api<{ producto: ProductoManual }>(`/api/admin/catalogos/${id}/productos`, f);
    setProductos((l) => (f.id ? (l || []).map((x) => (x.id === f.id ? r.producto : x)) : [r.producto, ...(l || [])]));
    // Categoría nueva: queda guardada en el catálogo
    if (cat && f.categoria && !cat.categorias.includes(f.categoria)) await guardarCat({ categorias: [...cat.categorias, f.categoria] }, true);
    return r.producto;
  };
  const guardarCat = async (p: Partial<Catalogo>, silencio = false) => {
    try {
      const r = await api<{ catalogo: Catalogo }>("/api/admin/catalogos", { id, ...p }, "PATCH");
      setCat(r.catalogo); recargarYo();
      if (!silencio) toast("Catálogo guardado ✔");
    } catch (e) { toast((e as Error).message, "err"); }
  };
  const alternar = async (p: ProductoManual) => {
    try { await guardarProducto({ ...p, activo: !p.activo }); toast(p.activo ? "Producto oculto" : "Producto visible ✔"); }
    catch (e) { toast((e as Error).message, "err"); }
  };
  const eliminar = async () => {
    if (!borrar) return;
    try { await api(`/api/admin/catalogos/${id}/productos?p=${borrar.id}`, undefined, "DELETE"); setProductos((l) => l && l.filter((x) => x.id !== borrar.id)); toast("Producto eliminado"); }
    catch (e) { toast((e as Error).message, "err"); }
    setBorrar(null);
  };

  if (!cat) return <div className="grid place-items-center py-24 text-neutral-400">{productos === null ? <Loader2 className="animate-spin" /> : "No tienes acceso a este catálogo."}</div>;
  const activos = (productos || []).filter((p) => p.activo);
  const agotados = activos.filter((p) => !stockTotal(p)).length;

  return (
    <Page title={`${cat.icono} ${cat.nombre}`} sub={`Sube tus productos uno por uno. Los pedidos de este catálogo llegan al WhatsApp ${cat.whatsappVisible || cat.whatsapp || "general de la tienda"}.`}
      actions={<div className="flex gap-2">
        <a href={`/c/${cat.id}`} target="_blank" className="inline-flex items-center gap-2 rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-sm font-semibold hover:bg-neutral-50">Ver en la tienda <ExternalLink size={15} /></a>
        <Btn onClick={() => { setTab("productos"); setForm({ ...VACIO, categoria: fcat || cat.categorias[0] || "", tallas: cat.tallas.map((t) => ({ talla: t, stock: 1 })) }); }}><Plus size={16} />Nuevo producto</Btn>
      </div>}>
      {!cat.activo && <p className="mb-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">Este catálogo está <b>oculto</b> en la tienda. Cuando tenga productos, el master lo puede activar en “Catálogos y WhatsApp”.</p>}
      <div className="mb-4"><Segmented id="tab-cat" value={tab} onChange={setTab} options={[["productos", "Productos"], ["ajustes", "Categorías, tallas y portada"]]} /></div>

      {tab === "productos" ? <>
        <div className="mb-5 grid grid-cols-3 gap-3">
          <Stat label="Productos" value={productos?.length ?? "…"} />
          <Stat label="Visibles" value={activos.length} tone="green" />
          <Stat label="Agotados" value={agotados} tone={agotados ? "red" : undefined} />
        </div>
        <Card right={<label className="flex items-center gap-2 rounded-xl border border-neutral-200 px-3"><Search size={15} className="text-neutral-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar producto o marca" className="h-9 w-48 outline-none" /></label>}
          title={`${visibles.length} producto${visibles.length === 1 ? "" : "s"}`}>
          {cat.categorias.length > 0 && (
            <div className="no-scrollbar mb-4 flex gap-1.5 overflow-x-auto">
              {["", ...cat.categorias].map((c) => (
                <button key={c || "todas"} onClick={() => setFcat(c)} className={`relative shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold ${fcat === c ? "text-white" : "text-neutral-600 hover:bg-neutral-100"}`}>
                  {fcat === c && <motion.span layoutId="fcat" className="absolute inset-0 rounded-full bg-neutral-900" />}
                  <span className="relative">{c || "Todas"} <small className="opacity-70">{(productos || []).filter((p) => !c || p.categoria === c).length}</small></span>
                </button>
              ))}
            </div>
          )}
          {productos && !productos.length && (
            <button onClick={() => setForm({ ...VACIO, categoria: cat.categorias[0] || "", tallas: cat.tallas.map((t) => ({ talla: t, stock: 1 })) })}
              className="grid w-full place-items-center gap-2 rounded-2xl border-2 border-dashed border-neutral-200 py-14 text-neutral-500 hover:border-neutral-900 hover:text-neutral-900">
              <ImagePlus size={34} /><b>Sube tu primer producto</b><small>Foto, nombre, marca, precio y tallas</small>
            </button>
          )}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            <AnimatePresence initial={false}>
              {visibles.map((p) => (
                <motion.div key={p.id} layout initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
                  className={`group overflow-hidden rounded-2xl border border-neutral-200 bg-white ${p.activo ? "" : "opacity-60"}`}>
                  <button onClick={() => setForm(p)} className="relative block aspect-[4/5] w-full overflow-hidden bg-neutral-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {p.imagenes[0] ? <img src={p.imagenes[0]} alt="" className="size-full object-cover transition group-hover:scale-105" /> : <ImagePlus className="m-auto text-neutral-300" size={36} />}
                    {!stockTotal(p) && <span className="absolute left-2 top-2 rounded-md bg-neutral-700 px-2 py-0.5 text-[11px] font-bold text-white">Agotado</span>}
                    {p.precioAntes && <span className="absolute right-2 top-2 rounded-md bg-red-600 px-2 py-0.5 text-[11px] font-bold text-white">-{Math.round((1 - p.precio / p.precioAntes) * 100)}%</span>}
                  </button>
                  <div className="grid gap-1 p-3">
                    <span className="text-[10.5px] font-bold uppercase tracking-wider text-neutral-500">{p.categoria || "Sin categoría"}</span>
                    <b className="line-clamp-2 text-[14px] leading-tight">{p.nombre}</b>
                    {p.marca && <span className="w-fit rounded-full border border-neutral-200 px-2 py-0.5 text-[10.5px] font-bold uppercase">{p.marca}</span>}
                    <span className="font-bold">{money(p.precio)} {p.precioAntes && <s className="text-xs font-normal text-neutral-400">{money(p.precioAntes)}</s>}</span>
                    <small className="text-neutral-500">{p.tallas.length ? p.tallas.filter((t) => t.stock > 0).map((t) => t.talla).join(" · ") || "sin stock" : "Talla única"} · {stockTotal(p)} und.</small>
                    <div className="mt-1 flex items-center justify-between">
                      <Switch on={p.activo} onChange={() => alternar(p)} />
                      <div className="flex gap-1">
                        <button onClick={() => setForm(p)} className="grid size-8 place-items-center rounded-lg hover:bg-neutral-100" aria-label="Editar"><Pencil size={15} /></button>
                        <button onClick={() => setBorrar(p)} className="grid size-8 place-items-center rounded-lg text-red-600 hover:bg-red-50" aria-label="Eliminar"><Trash2 size={15} /></button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </Card>
      </> : <AjustesCatalogo cat={cat} onGuardar={guardarCat} />}

      <EditorProducto form={form} cat={cat} marcas={marcas} onClose={() => setForm(null)}
        onGuardar={async (f) => { try { await guardarProducto(f); toast(f.id ? "Producto actualizado ✔" : "Producto creado ✔"); setForm(null); } catch (e) { toast((e as Error).message, "err"); } }} />
      <ConfirmDialog open={!!borrar} danger title={`¿Eliminar “${borrar?.nombre}”?`} text="Se borra con sus fotos. No se puede deshacer." confirmLabel="Sí, eliminar" onConfirm={eliminar} onCancel={() => setBorrar(null)} />
    </Page>
  );
}

function AjustesCatalogo({ cat, onGuardar }: { cat: Catalogo; onGuardar: (p: Partial<Catalogo>) => Promise<void> }) {
  const [c, setC] = useState(cat);
  useEffect(() => setC(cat), [cat]);
  const [g, setG] = useState(false);
  const subirLogo = async (file: File) => {
    try { const url = await subir(cat.id, await comprimir(file, 700, 0.92)); await onGuardar({ logo: url }); setC((x) => ({ ...x, logo: url })); }
    catch (e) { alert((e as Error).message); }
  };
  return (
    <Card>
      <div className="grid max-w-2xl gap-4">
        <Field label="Logo de este catálogo" hint="(sale en las facturas; la tienda queda de marca de agua)">
          <div className="flex items-center gap-3">
            <div className="grid h-20 w-40 place-items-center overflow-hidden rounded-xl border border-neutral-200 bg-[repeating-conic-gradient(#eee_0_25%,#fff_0_50%)] bg-[length:14px_14px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {c.logo ? <img src={c.logo} alt="" className="max-h-full max-w-full object-contain p-1" /> : <small className="text-neutral-400">Sin logo</small>}
            </div>
            <label className="cursor-pointer rounded-xl border border-neutral-200 px-4 py-2 text-sm font-semibold hover:bg-neutral-50">
              {c.logo ? "Cambiar" : "Subir logo"}
              <input type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) subirLogo(f); e.target.value = ""; }} />
            </label>
            {c.logo && <button type="button" onClick={async () => { await onGuardar({ logo: "" }); setC((x) => ({ ...x, logo: "" })); }} className="text-sm text-red-600 underline">Quitar</button>}
          </div>
        </Field>
        <Field label="Categorías" hint="(Enter para agregar — aparecen como filtros y en la portada)"><Etiquetas value={c.categorias} onChange={(v) => setC({ ...c, categorias: v })} placeholder="Sacos, Camisas, Gorras…" /></Field>
        <Field label="Tallas que manejas" hint="(se marcan solas al crear un producto)"><Etiquetas value={c.tallas} onChange={(v) => setC({ ...c, tallas: v })} placeholder="S, M, L, XL" sugeridas={["XS", "S", "M", "L", "XL", "XXL", "Única"]} /></Field>
        <Field label="Título de la portada"><input value={c.titulo} onChange={(e) => setC({ ...c, titulo: e.target.value })} placeholder={c.nombre} className={inputCls} /></Field>
        <Field label="Frase"><input value={c.eslogan} onChange={(e) => setC({ ...c, eslogan: e.target.value })} placeholder="Ropa urbana con envío a todo el país" className={inputCls} /></Field>
        <Field label="Estilo de la vista"><Segmented id="estilo-c" value={c.estilo as EstiloCatalogo} onChange={(v) => setC({ ...c, estilo: v })} options={[["moda", "Moda"], ["urbano", "Urbano"], ["minimal", "Minimal"]]} /></Field>
        <Btn disabled={g} onClick={async () => { setG(true); await onGuardar({ categorias: c.categorias, tallas: c.tallas, titulo: c.titulo, eslogan: c.eslogan, estilo: c.estilo }); setG(false); }} className="w-fit">Guardar</Btn>
      </div>
    </Card>
  );
}

type Foto = { url: string; k: string };
function EditorProducto({ form, cat, marcas, onClose, onGuardar }: { form: Form | null; cat: Catalogo; marcas: string[]; onClose: () => void; onGuardar: (f: Form) => Promise<void> }) {
  const [f, setF] = useState<Form | null>(form);
  const [fotos, setFotos] = useState<Foto[]>([]);
  const [subiendo, setSubiendo] = useState(0);
  const [recorte, setRecorte] = useState<{ k: string; pct: number; etapa: string } | null>(null);
  const [nuevaCat, setNuevaCat] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const { toast } = useAdmin();
  useEffect(() => {
    setF(form); setError(""); setNuevaCat(false);
    setFotos((form?.imagenes || []).map((url) => ({ url, k: url })));
  }, [form]);
  if (!f) return <Modal open={false} onClose={onClose}>{null}</Modal>;
  const set = (p: Partial<Form>) => setF((x) => x && { ...x, ...p });

  const agregar = async (files: FileList | File[]) => {
    const l = [...files].filter((x) => x.type.startsWith("image/")).slice(0, 10 - fotos.length);
    setSubiendo((n) => n + l.length);
    for (const file of l) {
      try { const url = await subir(cat.id, await comprimir(file)); setFotos((x) => [...x, { url, k: url }]); }
      catch (e) { toast((e as Error).message, "err"); }
      setSubiendo((n) => n - 1);
    }
  };
  const sinFondo = async (foto: Foto) => {
    setRecorte({ k: foto.k, pct: 0, etapa: "Preparando…" });
    try {
      const { quitarFondo } = await import("@/lib/quitarFondo");
      const png = await quitarFondo(foto.url, (pct, etapa) => setRecorte({ k: foto.k, pct, etapa }));
      const url = await subir(cat.id, await comprimir(png));
      setFotos((x) => x.map((y) => (y.k === foto.k ? { url, k: foto.k } : y)));
      toast("Fondo quitado ✂️");
    } catch (e) { toast("No se pudo quitar el fondo: " + (e as Error).message, "err"); }
    setRecorte(null);
  };
  const talla = (t: string) => f.tallas.find((x) => x.talla === t);
  const alternarTalla = (t: string) => set({ tallas: talla(t) ? f.tallas.filter((x) => x.talla !== t) : [...f.tallas, { talla: t, stock: 1 }] });
  const todasTallas = [...new Set([...cat.tallas, ...f.tallas.map((t) => t.talla)])];

  const guardar = async () => {
    const err = !f.nombre.trim() ? "Escribe el nombre" : !f.precio ? "Escribe el precio" : !fotos.length ? "Sube al menos una foto" : "";
    if (err) return setError(err);
    setGuardando(true); setError("");
    await onGuardar({ ...f, imagenes: fotos.map((x) => x.url) });
    setGuardando(false);
  };

  return (
    <Modal open={!!form} onClose={onClose} title={f.id ? "Editar producto" : `Nuevo producto · ${cat.nombre}`} wide>
      <div className="grid gap-4 text-neutral-900">
        {/* Fotos */}
        <div onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); agregar(e.dataTransfer.files); }}>
          <div className="mb-1.5 flex items-center justify-between text-[13px] font-semibold"><span>Fotos <small className="font-normal text-neutral-500">(la primera es la principal · arrastra para ordenar)</small></span><small className="text-neutral-500">{fotos.length}/10</small></div>
          <Reorder.Group axis="x" values={fotos} onReorder={setFotos} className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
            {fotos.map((x, i) => (
              <Reorder.Item key={x.k} value={x} className="relative size-28 shrink-0 cursor-grab overflow-hidden rounded-xl border border-neutral-200 bg-[repeating-conic-gradient(#eee_0_25%,#fff_0_50%)] bg-[length:16px_16px] active:cursor-grabbing">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={x.url} alt="" draggable={false} className="size-full object-contain" />
                {i === 0 && <span className="absolute left-1 top-1 rounded bg-neutral-900 px-1.5 text-[10px] font-bold text-white">Principal</span>}
                <button onClick={() => setFotos((l) => l.filter((y) => y.k !== x.k))} className="absolute right-1 top-1 grid size-6 place-items-center rounded-full bg-black/60 text-white" aria-label="Quitar foto"><X size={13} /></button>
                <div className="absolute inset-x-1 bottom-1 flex gap-1">
                  <button onClick={() => setFotos((l) => { const a = [...l]; if (i > 0) [a[i - 1], a[i]] = [a[i], a[i - 1]]; return a; })} className="grid size-6 place-items-center rounded bg-white/90" aria-label="Mover a la izquierda"><ChevronLeft size={13} /></button>
                  <button onClick={() => sinFondo(x)} disabled={!!recorte} className="flex flex-1 items-center justify-center gap-1 rounded bg-white/90 text-[10.5px] font-bold disabled:opacity-50" title="Quitar el fondo"><Scissors size={11} />Fondo</button>
                  <button onClick={() => setFotos((l) => { const a = [...l]; if (i < a.length - 1) [a[i + 1], a[i]] = [a[i], a[i + 1]]; return a; })} className="grid size-6 place-items-center rounded bg-white/90" aria-label="Mover a la derecha"><ChevronRight size={13} /></button>
                </div>
                {recorte?.k === x.k && (
                  <div className="absolute inset-0 grid place-items-center bg-white/85 p-2 text-center text-[10.5px] font-semibold">
                    <div><Loader2 size={18} className="mx-auto mb-1 animate-spin" />{recorte.etapa}{recorte.pct > 0 && recorte.pct < 100 ? ` ${recorte.pct}%` : ""}</div>
                  </div>
                )}
              </Reorder.Item>
            ))}
            {fotos.length < 10 && (
              <button onClick={() => input.current?.click()} className="grid size-28 shrink-0 place-items-center rounded-xl border-2 border-dashed border-neutral-300 text-neutral-500 hover:border-neutral-900 hover:text-neutral-900">
                {subiendo ? <Loader2 className="animate-spin" /> : <span className="grid place-items-center gap-1 text-xs font-semibold"><ImagePlus size={24} />Agregar fotos</span>}
              </button>
            )}
          </Reorder.Group>
          <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => { if (e.target.files) agregar(e.target.files); e.target.value = ""; }} />
          <p className="mt-1 text-[11.5px] text-neutral-500">✂️ “Fondo” quita el fondo de la foto gratis en tu navegador (la primera vez tarda un poco porque descarga el recortador).</p>
        </div>

        <Field label="Nombre del producto"><input value={f.nombre} onChange={(e) => set({ nombre: e.target.value })} placeholder="Buzo oversize negro" className={inputCls} /></Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Marca" hint="(se muestra debajo del producto)">
            <input value={f.marca} onChange={(e) => set({ marca: e.target.value })} list="marcas-cat" placeholder="Nike, Adidas, Essentials…" className={inputCls} />
            <datalist id="marcas-cat">{marcas.map((m) => <option key={m} value={m} />)}</datalist>
          </Field>
          <Field label="Categoría">
            {nuevaCat || !cat.categorias.length ? (
              <input value={f.categoria} onChange={(e) => set({ categoria: e.target.value })} placeholder="Nueva categoría" className={inputCls} autoFocus={nuevaCat} />
            ) : (
              <select value={f.categoria} onChange={(e) => (e.target.value === "__nueva" ? (setNuevaCat(true), set({ categoria: "" })) : set({ categoria: e.target.value }))} className={inputCls}>
                <option value="">Sin categoría</option>
                {cat.categorias.map((c) => <option key={c}>{c}</option>)}
                <option value="__nueva">+ Nueva categoría…</option>
              </select>
            )}
          </Field>
        </div>
        <Field label="Para" hint="(filtro Mujer / Hombre / Unisex de la tienda)">
          <div className="flex flex-wrap gap-1.5">
            {([["", "Sin indicar"], ["mujer", "Mujer"], ["hombre", "Hombre"], ["unisex", "Unisex"]] as const).map(([v, t]) => (
              <button key={v} type="button" onClick={() => set({ genero: v || undefined })}
                className={`rounded-full border px-3 py-1.5 text-[13px] font-semibold ${(f.genero || "") === v ? "border-neutral-900 bg-neutral-900 text-white" : "border-neutral-200"}`}>{t}</button>
            ))}
          </div>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Precio"><input inputMode="numeric" value={f.precio ? money(f.precio) : ""} onChange={(e) => set({ precio: Number(e.target.value.replace(/\D/g, "")) || 0 })} placeholder="$ 120.000" className={inputCls + " font-bold"} /></Field>
          <Field label="Precio antes" hint="(opcional, para promo)"><input inputMode="numeric" value={f.precioAntes ? money(f.precioAntes) : ""} onChange={(e) => set({ precioAntes: Number(e.target.value.replace(/\D/g, "")) || null })} placeholder="$ 150.000" className={inputCls} /></Field>
        </div>
        <div>
          <div className="mb-1.5 flex items-center justify-between text-[13px] font-semibold"><span>Tallas y unidades disponibles</span>
            <button type="button" onClick={() => set({ tallas: [] })} className={`rounded-lg px-2 py-0.5 text-xs ${f.tallas.length ? "text-neutral-500 underline" : "bg-neutral-900 text-white"}`}>Talla única</button></div>
          <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
            {todasTallas.map((t) => {
              const x = talla(t);
              return (
                <div key={t} className={`flex items-center gap-1.5 rounded-xl border p-1.5 ${x ? "border-neutral-900 bg-neutral-50" : "border-neutral-200"}`}>
                  <button type="button" onClick={() => alternarTalla(t)} className={`grid h-8 min-w-9 place-items-center rounded-lg px-1.5 text-sm font-bold ${x ? "bg-neutral-900 text-white" : "bg-neutral-100 text-neutral-500"}`}>{t}</button>
                  {x && <input type="number" min={0} value={x.stock} onChange={(e) => set({ tallas: f.tallas.map((y) => (y.talla === t ? { ...y, stock: Math.max(0, Number(e.target.value) || 0) } : y)) })} className="h-8 w-full min-w-0 rounded-lg border border-neutral-200 px-1.5 text-center text-sm" aria-label={`Unidades talla ${t}`} />}
                </div>
              );
            })}
            <input placeholder="+ otra" onKeyDown={(e) => { const v = (e.target as HTMLInputElement).value.trim(); if (e.key === "Enter" && v) { e.preventDefault(); if (!talla(v)) set({ tallas: [...f.tallas, { talla: v, stock: 1 }] }); (e.target as HTMLInputElement).value = ""; } }}
              className="h-11 rounded-xl border border-dashed border-neutral-300 px-2 text-center text-sm outline-none focus:border-neutral-900" />
          </div>
          <small className="mt-1 block text-neutral-500">{f.tallas.length ? "Con 0 unidades la talla aparece agotada." : "Sin tallas: el producto se vende como talla única."}</small>
        </div>
        <Field label="Descripción" hint="(opcional)"><textarea rows={3} value={f.descripcion} onChange={(e) => set({ descripcion: e.target.value })} placeholder="Material, cómo queda, cuidados…" className={inputCls} /></Field>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Switch on={f.activo} onChange={(v) => set({ activo: v })} label={f.activo ? "Visible en la tienda" : "Oculto"} />
          {f.precioAntes && f.precioAntes > f.precio ? <Pill tone="red">Promo -{Math.round((1 - f.precio / f.precioAntes) * 100)}%</Pill> : null}
        </div>
        {error && <p className="text-sm font-semibold text-red-600">{error}</p>}
        <Btn onClick={guardar} disabled={guardando || subiendo > 0 || !!recorte} className="h-12">{guardando ? <Loader2 className="animate-spin" size={18} /> : null}{f.id ? "Guardar cambios" : "Publicar producto"}</Btn>
      </div>
    </Modal>
  );
}
