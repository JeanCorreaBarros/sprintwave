"use client";
import { AnimatePresence, motion } from "motion/react";
import { Copy, Dices, Download, Link2, Loader2, Scissors, Search, Share2, Sparkles, Trash2, Wand2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { api, useAdmin, type AjustesPanel } from "@/components/admin/AdminData";
import type { DatosVendedor } from "@/lib/vendedorPanel";
import { Btn, Card, Field, inputCls, Page, Pill, Segmented, Switch } from "@/components/admin/ui";
import { ESTILOS } from "@/lib/estilos";
import { money } from "@/lib/format";
import { aplicarPrecios } from "@/lib/pricing";
import { downloadCanvas, drawPromo, shareCanvas, type Formato } from "@/lib/promoCanvas";
import type { Catalogo, Producto, ProductoManual, ProductoPrivado } from "@/lib/types";
import { DISENOS, drawDiseno, PALETAS, type Diseno, type Paleta } from "@/lib/disenosPromo";

/** Producto de un catálogo manual → mismo formato que el catálogo público */
const aPublico = (p: ProductoManual): Producto => ({ id: p.id, nombre: p.nombre, marca: p.marca, modelo: p.categoria, categoria: p.categoria, descripcion: p.descripcion, precio: p.precio, precioAntes: p.precioAntes,
  imagenes: p.imagenes, disponible: p.activo, tallas: (p.tallas.length ? p.tallas : [{ talla: "Única", stock: 1 }]).map((t) => ({ ...t, precio: p.precio, precioAntes: p.precioAntes })) });
const recortes = new Map<string, string>(); // foto → PNG sin fondo (se guarda mientras la página esté abierta)

type AiItem = { name: string; url: string; estilo?: string; formato?: string; fecha?: string };
const PALETA_INICIAL: Paleta = { nombre: "Tus colores", a: "#e11d48", b: "#fff1f2", acc: "#111111" };
const TITULARES = ["", "Nuevo ingreso", "Últimas unidades", "Promo de la semana", "Más vendido", "Edición limitada"];

export default function Promos() {
  const { A: Adueno, productos: prodDueno, toast, yo } = useAdmin();
  // Vendedor: usa SOLO lo público de la tienda (precios finales, sin costos, proveedor ni márgenes) y no usa la IA
  const vend = yo?.vendedor;
  const [dv, setDv] = useState<DatosVendedor | null>(null);
  useEffect(() => { if (vend) api<DatosVendedor>("/api/admin/vendedor").then(setDv).catch((e) => toast(e.message, "err")); }, [vend, toast]);
  const A = useMemo<AjustesPanel | null>(() => (vend ? (dv?.ajustes ? ({ ...dv.ajustes, sitio: dv.sitio, openaiConfigurada: false } as unknown as AjustesPanel) : null) : Adueno), [vend, dv, Adueno]);
  // (los productos públicos no traen tienda de origen: pasan el filtro de tiendas prendidas, ya vienen filtrados)
  const productos = (vend ? dv?.productos || [] : prodDueno) as ProductoPrivado[];
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<Producto | null>(null);
  const [catalogos, setCatalogos] = useState<Catalogo[]>([]);
  const [catSel, setCatSel] = useState("tenis");
  const [otros, setOtros] = useState<Producto[]>([]);
  const [modo, setModo] = useState<"diseno" | "clasico">("diseno");
  const [diseno, setDiseno] = useState<Diseno>("rasgado");
  const [paleta, setPaleta] = useState("verde");
  // Tu propia paleta: se recuerda en este navegador
  const [mia, setMia] = useState<Paleta>(PALETA_INICIAL);
  useEffect(() => { try { const g = JSON.parse(localStorage.getItem("promo-paleta") || "null"); if (g?.a) setMia({ ...PALETA_INICIAL, ...g }); } catch {} }, []);
  const cambiarMia = (k: "a" | "b" | "acc", v: string) => { const n = { ...mia, [k]: v }; setMia(n); setPaleta("mia"); try { localStorage.setItem("promo-paleta", JSON.stringify(n)); } catch {} };
  const paletaActual = paleta === "mia" ? mia : PALETAS[paleta] || PALETAS.verde;
  const [semilla, setSemilla] = useState(7);
  const [recorte, setRecorte] = useState<string | null>(null);
  const [recortando, setRecortando] = useState<string | null>(null);
  const [foto, setFoto] = useState(0);
  const [estilo, setEstilo] = useState("estudio");
  const [extra, setExtra] = useState("");
  const [fmt, setFmt] = useState<Formato>("story");
  const [calidad, setCalidad] = useState<"low" | "medium" | "high">("medium");
  const [busy, setBusy] = useState(false);
  const [items, setItems] = useState<AiItem[]>([]);
  const [fondo, setFondo] = useState<string | null>(null);
  const [titular, setTitular] = useState("");
  const [verPromo, setVerPromo] = useState(true);
  const [verPrecio, setVerPrecio] = useState(true);
  const [tema, setTema] = useState<"light" | "dark">("light");
  const [caption, setCaption] = useState("");
  const [capBusy, setCapBusy] = useState(false);
  const [red, setRed] = useState<"instagram" | "whatsapp">("instagram");
  const cv = useRef<HTMLCanvasElement>(null);

  useEffect(() => { api<{ catalogos: Catalogo[] }>("/api/admin/catalogos").then((r) => setCatalogos(r.catalogos)).catch(() => {}); }, []);
  useEffect(() => {
    setSel(null);
    if (catSel === "tenis") return setOtros([]);
    api<{ productos: ProductoManual[] }>(`/api/admin/catalogos/${catSel}/productos`).then((r) => setOtros(r.productos.map(aPublico))).catch(() => setOtros([]));
  }, [catSel]);
  const esTenis = catSel === "tenis";
  const cat = catalogos.find((c) => c.id === catSel);
  // El WhatsApp de la promo es el del catálogo
  // En el afiche va el dominio de tu tienda (ej. mitienda.com) en vez del celular
  const dominio = useMemo(() => {
    const s = A?.sitio || (typeof location !== "undefined" ? location.origin : "");
    try { return new URL(s).host.replace(/^www\./, ""); } catch { return ""; }
  }, [A?.sitio]);
  const Ac = useMemo(() => {
    if (!A) return A;
    const base = cat?.whatsapp ? { ...A, whatsapp: cat.whatsapp, whatsappVisible: cat.whatsappVisible || cat.whatsapp } : A;
    return { ...base, dominio: dominio || undefined };
  }, [A, cat, dominio, esTenis]);
  const list = useMemo(() => {
    const w = q.toLowerCase().split(/\s+/).filter(Boolean);
    // tenis: solo lo que tu cliente puede ver (tiendas prendidas y productos no ocultos)
    const ocultos = new Set(A?.ocultos || []);
    const activa = (f?: string) => (f === "t2" ? A?.fuente2Activa === true : A?.fuente1Activa !== false);
    const base = esTenis ? productos.filter((p) => activa(p.fuente) && !ocultos.has(p.id)) : otros;
    return base.filter((p) => p.disponible && w.every((x) => (p.nombre + " " + p.marca).toLowerCase().includes(x))).slice(0, 40);
  }, [q, productos, otros, esTenis, A]);
  // desde "Vender": /admin/promos?p=ID abre ese producto
  const pInicial = useRef<string | null>(typeof location !== "undefined" ? new URLSearchParams(location.search).get("p") : null);
  useEffect(() => { const id = pInicial.current; if (!id) return; const p = productos.find((x) => x.id === id); if (p) { setSel(p); pInicial.current = null; } }, [productos]);
  // si apagas la tienda del producto elegido, se suelta
  useEffect(() => { if (sel && esTenis && !list.some((p) => p.id === sel.id) && !q) setSel(null); }, [list]); // eslint-disable-line react-hooks/exhaustive-deps
  const pv0 = useMemo(() => (sel && A ? (esTenis && !vend ? aplicarPrecios({ ...sel, url: "" }, A) : sel) : null), [sel, A, esTenis]);
  // "Mostrar promo" apagado: solo el precio final, sin precio tachado ni % de descuento
  const pv = useMemo(() => (pv0 && !verPromo ? { ...pv0, precioAntes: null, tallas: pv0.tallas.map((t) => ({ ...t, precioAntes: null })) } : pv0), [pv0, verPromo]);

  useEffect(() => {
    if (!sel) return;
    setFoto(0); setFondo(null); setCaption(""); setRecorte(null);
    if (!esTenis || vend) return setItems([]);
    api<{ items: AiItem[] }>(`/api/admin/ai/list?productId=${encodeURIComponent(sel.id)}`).then((r) => setItems(r.items)).catch(() => setItems([]));
  }, [sel, esTenis]);
  // Foto elegida: si ya se recortó antes, se reutiliza
  useEffect(() => { setRecorte(sel ? recortes.get(sel.imagenes[foto]) || null : null); }, [sel, foto]);
  useEffect(() => {
    if (!pv || !Ac || !cv.current) return;
    if (modo === "diseno") drawDiseno(cv.current, { ...pv, imagenes: [pv.imagenes[foto] || pv.imagenes[0], ...pv.imagenes] }, Ac, { formato: fmt, diseno, paleta: paletaActual, recorte, titular, semilla, sinPrecio: !verPrecio });
    else drawPromo(cv.current, pv, Ac, { formato: fmt, tema, fondoIA: fondo || undefined, titular });
  }, [pv, Ac, fmt, tema, fondo, titular, modo, diseno, paletaActual, recorte, semilla, foto, verPrecio]);
  const quitar = async () => {
    if (!sel) return;
    const src = sel.imagenes[foto];
    setRecortando("Preparando…");
    try {
      const { quitarFondo } = await import("@/lib/quitarFondo");
      const png = await quitarFondo(src, (pct, etapa) => setRecortando(`${etapa}${pct > 0 && pct < 100 ? ` ${pct}%` : ""}`));
      const url = URL.createObjectURL(png);
      recortes.set(src, url); setRecorte(url); toast("Fondo quitado ✂️");
    } catch (e) { toast("No se pudo quitar el fondo: " + (e as Error).message, "err"); }
    setRecortando(null);
  };
  const sorprender = () => {
    const ds = Object.keys(DISENOS) as Diseno[], ps = Object.keys(PALETAS);
    setDiseno(ds[Math.floor(Math.random() * ds.length)]); setPaleta(ps[Math.floor(Math.random() * ps.length)]); setSemilla(Math.floor(Math.random() * 1e6) + 1);
  };
  if (!A) return null;

  const generar = async () => {
    if (!sel) return;
    setBusy(true);
    try {
      const r = await api<{ url: string; name: string }>("/api/admin/ai/image", { productId: sel.id, estilo, extra, formato: fmt, calidad, foto });
      const it = { name: r.name, url: r.url, estilo, formato: fmt, fecha: new Date().toISOString() };
      setItems((x) => [it, ...x]); setFondo(r.url);
      toast("¡Imagen generada! ✨");
    } catch (e) { toast((e as Error).message, "err"); }
    setBusy(false);
  };
  // Link del producto (con el ID del vendedor si es un vendedor) y compartir la imagen + texto con el link
  const linkProducto = sel ? `${(A.sitio || location.origin).replace(/\/$/, "")}${esTenis ? "" : `/c/${catSel}`}/p/${encodeURIComponent(sel.id)}${vend ? `?v=${vend}` : ""}` : "";
  const compartir = async () => {
    if (!cv.current || !sel) return;
    const texto = `👟 ${sel.nombre}${verPrecio && pv ? ` — ${money(pv.precio)}` : ""}\n🛒 Pídelo aquí: ${linkProducto}`;
    try {
      const ok = await shareCanvas(cv.current, `${sel.id}-${fmt}.jpg`, texto);
      // sin "compartir" (computador): se descarga la imagen y se copia el texto con el link para pegarlo
      if (!ok) { await navigator.clipboard.writeText(texto).catch(() => {}); toast("Imagen descargada y texto con el link copiado ✔"); }
    } catch { /* el usuario cerró el menú de compartir */ }
  };
  const genCaption = async () => {
    if (!sel) return;
    setCapBusy(true);
    try { setCaption((await api<{ texto: string }>("/api/admin/ai/caption", { productId: sel.id, red })).texto); } catch (e) { toast((e as Error).message, "err"); }
    setCapBusy(false);
  };

  return (
    <Page title={vend ? "Afiches para redes" : "Estudio de promos"} sub={vend ? "Crea un afiche, compártelo a tu Estado de WhatsApp o a Instagram con tu link de venta, o descárgalo." : "Quita el fondo de la foto y crea afiches con diseño, precio, tallas y tu WhatsApp. O genera una escena con IA."}
      actions={vend ? undefined : A.openaiConfigurada ? <Pill tone="green">OpenAI conectada</Pill> : <Link href="/admin/ajustes"><Pill tone="red">Configura tu llave de OpenAI →</Pill></Link>}>
      <div className="grid gap-5 xl:grid-cols-[320px_1fr_380px]">
        {/* 1. Producto */}
        <Card title="1 · Elige el producto">
          {catalogos.length > 1 && (
            <select value={catSel} onChange={(e) => setCatSel(e.target.value)} className={inputCls + " mb-2"}>
              {catalogos.map((c) => <option key={c.id} value={c.id}>{c.icono} {c.nombre}</option>)}
            </select>
          )}
          <label className="mb-2 flex items-center gap-2 rounded-xl border border-neutral-200 px-3"><Search size={16} className="text-neutral-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar…" className="h-10 flex-1 outline-none" /></label>
          <div className="grid max-h-[62vh] gap-1 overflow-auto pr-1">
            {list.map((p) => (
              <button key={p.id} onClick={() => setSel(p)} className={`flex items-center gap-2.5 rounded-xl p-1.5 text-left transition ${sel?.id === p.id ? "bg-neutral-900 text-white" : "hover:bg-neutral-100"}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.imagenes[0]} alt="" className="size-11 rounded-lg object-cover" />
                <span className="min-w-0 flex-1"><b className="block truncate text-[13px]">{p.nombre}</b><small className="opacity-60">{p.marca}</small></span>
              </button>
            ))}
          </div>
        </Card>

        {/* 2. Generar */}
        <div>
          {!sel ? (
            <Card><div className="grid h-80 place-items-center text-center text-neutral-500"><div><Wand2 className="mx-auto mb-3" size={36} />Elige un producto para empezar</div></div></Card>
          ) : (
            <>
              <Card title="2 · Diseño">
                <Field label="Foto">
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {sel.imagenes.map((src, i) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img key={src} src={src} alt="" onClick={() => setFoto(i)} className={`size-16 shrink-0 cursor-pointer rounded-xl object-cover transition ${foto === i ? "ring-2 ring-neutral-900 ring-offset-2" : "opacity-60 hover:opacity-100"}`} />
                    ))}
                  </div>
                </Field>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Btn variant={recorte ? "ghost" : "dark"} disabled={!!recortando} onClick={quitar}>
                    {recortando ? <Loader2 size={16} className="animate-spin" /> : <Scissors size={16} />}{recortando || (recorte ? "Fondo quitado ✓ (repetir)" : "Quitar fondo")}
                  </Btn>
                  {!recorte && !recortando && <small className="text-neutral-500">Gratis, en tu navegador. La primera vez descarga el recortador (~180 MB).</small>}
                </div>
                <div className="mt-4"><Segmented id="modo" value={modo} onChange={setModo} options={[["diseno", "✨ Diseños de afiche"], ["clasico", vend ? "Tarjeta" : "Tarjeta / escena IA"]]} /></div>
                {modo === "diseno" && <>
                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {(Object.entries(DISENOS) as [Diseno, string][]).map(([k, n]) => (
                      <motion.button key={k} whileTap={{ scale: 0.95 }} onClick={() => setDiseno(k)}
                        className={`relative rounded-xl border px-2 py-2.5 text-[12.5px] font-semibold ${diseno === k ? "border-neutral-900 text-white" : "border-neutral-200"}`}>
                        {diseno === k && <motion.span layoutId="diseno" className="absolute inset-0 rounded-xl bg-neutral-900" />}
                        <span className="relative">{n}</span>
                      </motion.button>
                    ))}
                    <motion.button whileTap={{ scale: 0.9, rotate: 20 }} onClick={sorprender} className="flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-neutral-400 px-2 py-2.5 text-[12.5px] font-semibold"><Dices size={15} />Sorpréndeme</motion.button>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {Object.entries(PALETAS).map(([k, pa]) => (
                      <button key={k} onClick={() => setPaleta(k)} title={pa.nombre} aria-label={`Paleta ${pa.nombre}`}
                        className={`flex h-9 overflow-hidden rounded-full border-2 ${paleta === k ? "border-neutral-900" : "border-transparent"}`}>
                        <span className="w-5" style={{ background: pa.a }} /><span className="w-3" style={{ background: pa.b }} /><span className="w-2" style={{ background: pa.acc }} />
                      </button>
                    ))}
                    <button onClick={() => setPaleta("mia")} title="Tus colores" aria-label="Tus colores"
                      className={`flex h-9 items-center gap-1 overflow-hidden rounded-full border-2 pr-2.5 text-[12px] font-semibold ${paleta === "mia" ? "border-neutral-900" : "border-neutral-200"}`}>
                      <span className="h-full w-5" style={{ background: mia.a }} /><span className="h-full w-3" style={{ background: mia.b }} /><span className="h-full w-2" style={{ background: mia.acc }} />🎨 Tus colores
                    </button>
                  </div>
                  <AnimatePresence initial={false}>
                    {paleta === "mia" && (
                      <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                        <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-neutral-50 p-3">
                          {([["a", "Color principal"], ["b", "Color claro"], ["acc", "Detalles / sello"]] as const).map(([k, n]) => (
                            <label key={k} className="grid cursor-pointer gap-1 text-[12px] font-semibold text-neutral-600">{n}
                              <span className="flex items-center gap-2 rounded-lg border border-neutral-200 bg-white p-1.5">
                                <input type="color" value={mia[k]} onChange={(e) => cambiarMia(k, e.target.value)} className="size-8 cursor-pointer rounded border-0 bg-transparent p-0" />
                                <span className="font-mono text-[11.5px] uppercase text-neutral-500">{mia[k]}</span>
                              </span>
                            </label>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                  <div className="mt-3"><Segmented id="fmt-d" value={fmt} onChange={setFmt} options={[["story", "Historia"], ["post", "Post"], ["square", "Cuadrado"]]} /></div>
                  {!recorte && <p className="mt-2 text-xs text-amber-700">Tip: quita el fondo para que el producto “flote” sobre el diseño, como en los afiches de marca.</p>}
                </>}
              </Card>
              {modo === "clasico" && esTenis && !vend && <Card title="Escena con IA">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {Object.entries(ESTILOS).map(([k, e]) => (
                    <motion.button key={k} whileTap={{ scale: 0.95 }} onClick={() => setEstilo(k)}
                      className={`relative rounded-xl border px-2 py-2.5 text-[12.5px] font-semibold ${estilo === k ? "border-neutral-900 text-white" : "border-neutral-200"}`}>
                      {estilo === k && <motion.span layoutId="estilo" className="absolute inset-0 rounded-xl bg-neutral-900" />}
                      <span className="relative">{e.nombre}</span>
                    </motion.button>
                  ))}
                </div>
                <div className="mt-4"><Field label="Indicación extra" hint="opcional"><input className={inputCls} value={extra} onChange={(e) => setExtra(e.target.value)} placeholder="Ej: fondo con colores de navidad" /></Field></div>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <Segmented id="fmt" value={fmt} onChange={setFmt} options={[["story", "Historia"], ["post", "Post"], ["square", "Cuadrado"]]} />
                  <Segmented id="cal" value={calidad} onChange={setCalidad} options={[["low", "Rápida"], ["medium", "Media"], ["high", "Alta"]]} />
                  <Btn className="ml-auto" disabled={busy || !A.openaiConfigurada} onClick={generar}>
                    {busy ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}{busy ? "Generando… (30–90 s)" : "Generar con IA"}
                  </Btn>
                </div>
              </Card>}

              {modo === "clasico" && items.length > 0 && (
                <Card title="Imágenes generadas" right={<button onClick={() => setFondo(null)} className={`text-xs font-semibold ${!fondo ? "underline" : ""}`}>Usar foto original</button>}>
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    <AnimatePresence initial={false}>
                      {busy && <motion.div key="loading" initial={{ opacity: 0, width: 0 }} animate={{ opacity: 1, width: 80 }} className="h-28 shrink-0 animate-pulse rounded-xl bg-gradient-to-br from-neutral-200 to-neutral-100" />}
                      {items.map((it) => (
                        <motion.div key={it.name} layout initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} className="group relative shrink-0">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={it.url} alt="" onClick={() => setFondo(it.url)} className={`h-28 cursor-pointer rounded-xl object-cover transition ${fondo === it.url ? "ring-2 ring-neutral-900 ring-offset-2" : ""}`} />
                          <button aria-label="Borrar" onClick={async () => { await api(`/api/admin/ai/list?name=${it.name}`, undefined, "DELETE"); setItems((x) => x.filter((y) => y.name !== it.name)); if (fondo === it.url) setFondo(null); }}
                            className="absolute right-1 top-1 hidden rounded-full bg-black/60 p-1 text-white group-hover:block"><Trash2 size={12} /></button>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>
                </Card>
              )}

              {esTenis && !vend && <Card title="✍️ Texto para publicar (IA)" right={<Segmented id="red" value={red} onChange={setRed} options={[["instagram", "Instagram"], ["whatsapp", "Estado WA"]]} />}>
                <AnimatePresence mode="wait">
                  {caption ? (
                    <motion.pre key="c" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="whitespace-pre-wrap rounded-xl bg-neutral-50 p-3 font-sans text-sm">{caption}</motion.pre>
                  ) : <p key="e" className="text-sm text-neutral-500">Genera un texto de venta con el precio de tu catálogo ({pv ? money(pv.precio) : ""}) y las tallas disponibles.</p>}
                </AnimatePresence>
                <div className="mt-3 flex gap-2">
                  <Btn variant="ghost" disabled={capBusy || !A.openaiConfigurada} onClick={genCaption}>{capBusy ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}{caption ? "Otro texto" : "Generar texto"}</Btn>
                  {caption && <Btn variant="ghost" onClick={() => navigator.clipboard.writeText(caption).then(() => toast("Texto copiado ✔"))}><Copy size={16} />Copiar</Btn>}
                </div>
              </Card>}
            </>
          )}
        </div>

        {/* 3. Resultado */}
        {sel && (
          <Card title="3 · Resultado final">
            <div className="relative grid place-items-center rounded-2xl bg-neutral-100 p-3">
              <canvas ref={cv} className="max-h-[56vh] max-w-full rounded-lg shadow-xl" />
              <AnimatePresence>
                {busy && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-3 grid place-items-center rounded-lg bg-black/50 text-white backdrop-blur-sm">
                    <div className="text-center"><motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 2, ease: "linear" }}><Sparkles size={34} className="mx-auto" /></motion.div>
                      <p className="mt-2 text-sm font-semibold">La IA está creando tu escena…</p></div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <div className="mt-3 grid gap-3">
              {modo === "diseno" && (
                <label className="flex items-center justify-between gap-2 rounded-xl bg-neutral-50 px-3 py-2.5 text-sm">
                  <span><b>Mostrar precio</b><small className="block text-neutral-500">Apágalo para un afiche solo con el producto, tallas y tu dominio</small></span>
                  <Switch on={verPrecio} onChange={setVerPrecio} />
                </label>
              )}
              {pv0?.precioAntes && verPrecio ? (
                <label className="flex items-center justify-between gap-2 rounded-xl bg-neutral-50 px-3 py-2.5 text-sm">
                  <span><b>Mostrar promo en el precio</b><small className="block text-neutral-500">Precio antes {money(pv0.precioAntes)} tachado y % de descuento</small></span>
                  <Switch on={verPromo} onChange={setVerPromo} />
                </label>
              ) : null}
              <Field label="Titular"><select className={inputCls} value={titular} onChange={(e) => setTitular(e.target.value)}>{TITULARES.map((t) => <option key={t} value={t}>{t || "Sin titular"}</option>)}</select></Field>
              {modo === "clasico" && !fondo && <Segmented id="tema" value={tema} onChange={setTema} options={[["light", "Claro"], ["dark", "Oscuro"]]} />}
              <div className="grid grid-cols-2 gap-2">
                <Btn variant="green" onClick={compartir}><Share2 size={16} />Compartir</Btn>
                <Btn variant="ghost" onClick={() => navigator.clipboard.writeText(linkProducto).then(() => toast("Link copiado ✔")).catch(() => toast("No se pudo copiar", "err"))}><Link2 size={16} />Copiar link</Btn>
              </div>
              <Btn variant="ghost" onClick={() => cv.current && downloadCanvas(cv.current, `${sel.id}-${fmt}-${modo === "diseno" ? diseno : fondo ? "ia" : "tarjeta"}.jpg`)}><Download size={16} />Descargar imagen</Btn>
              <p className="text-xs text-neutral-500">“Compartir” en el celular abre WhatsApp (Estado) o Instagram con la imagen{vend ? " y tu link de venta" : " y el link del producto"}. {dominio ? `Abajo dice “Compra en ${dominio}”. ` : ""}Precio y tallas salen de tu catálogo ({pv ? money(pv.precio) : ""}), nunca los inventa la IA.</p>
            </div>
          </Card>
        )}
      </div>
    </Page>
  );
}
