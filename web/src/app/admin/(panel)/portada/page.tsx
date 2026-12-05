"use client";
import { AnimatePresence, motion, Reorder } from "motion/react";
import { Copy, GripVertical, ImagePlus, Loader2, Pause, Play, Plus, Save, Search, Sparkles, Trash2, Undo2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { api, useAdmin } from "@/components/admin/AdminData";
import { Btn, Card, Field, inputCls, Page, Segmented, Switch } from "@/components/admin/ui";
import { Hero } from "@/components/catalog/Hero";
import { FONDOS, nuevaSlide, PORTADA_DEFAULT, type DisenoPortada, type Portada, type Slide, type TipoSlide } from "@/lib/portada";
import { aplicarPrecios } from "@/lib/pricing";

/** Tipos de diapositiva con su plantilla inicial */
const TIPOS: [TipoSlide, string, string, string, Partial<Slide>][] = [
  ["foto", "📷", "Foto con texto", "Tu foto o la de un producto", { titulo: "NUEVA\nCOLECCIÓN", boton: "Ver colección" }],
  ["promos", "🔥", "Promos automáticas", "Muestra solos los productos en promo", { titulo: "HASTA\n-{descuento}% OFF", texto: "{promos} referencias con descuento. ¡Por tiempo limitado!", boton: "Ver promociones", accion: "promo", fondo: "#d7263d" }],
  ["producto", "⭐", "Producto estrella", "Un producto con su precio", { titulo: "", texto: "", boton: "¡Lo quiero!", accion: "producto", fondo: "#111111" }],
  ["figura", "🐻", "Personaje / imagen PNG", "Tu mascota o una imagen recortada", { titulo: "¡HOLA!\nBIENVENIDO", texto: "Encuentra tu próximo par favorito", boton: "Ver tienda", fondo: "#f5c400", alinear: "izq" }],
];
const ICONO_TIPO: Record<TipoSlide, string> = { foto: "📷", promos: "🔥", producto: "⭐", figura: "🐻" };

const DISENOS: [DisenoPortada, string, string][] = [
  ["completo", "Foto completa", "Foto de fondo y texto abajo"],
  ["centrado", "Centrado", "Texto grande en el centro"],
  ["dividido", "Dividido", "Texto a un lado, foto al otro"],
  ["compacto", "Banner", "Franja más baja tipo promo"],
];

function Mini({ d }: { d: DisenoPortada }) {
  const bar = (w: string, extra = "") => <span className={`block h-1.5 rounded-full bg-white ${w} ${extra}`} />;
  if (d === "dividido") return <div className="grid h-full grid-cols-2"><div className="flex flex-col justify-center gap-1 bg-neutral-900 p-2">{bar("w-10")}{bar("w-7")}<span className="mt-1 block h-2 w-8 rounded bg-white/90" /></div><div className="bg-gradient-to-br from-amber-200 to-stone-400" /></div>;
  if (d === "compacto") return <div className="flex h-full items-center bg-gradient-to-r from-neutral-900 via-neutral-900/70 to-stone-400 p-2"><div className="grid gap-1">{bar("w-10")}{bar("w-6")}</div></div>;
  if (d === "centrado") return <div className="grid h-full place-items-center bg-gradient-to-br from-stone-500 to-neutral-800"><div className="grid justify-items-center gap-1">{bar("w-14")}{bar("w-9")}<span className="mt-1 block h-2 w-8 rounded bg-white/90" /></div></div>;
  return <div className="flex h-full items-end bg-gradient-to-b from-stone-400 to-neutral-900 p-2"><div className="grid gap-1">{bar("w-12")}{bar("w-8")}<span className="mt-1 block h-2 w-10 rounded bg-white/90" /></div></div>;
}

export default function PortadaPage() {
  const { A, productos, save, toast } = useAdmin();
  const [p, setP] = useState<Portada | null>(null);
  const [sel, setSel] = useState(0);
  const [disp, setDisp] = useState<"movil" | "pc">("pc");
  const [play, setPlay] = useState(false);
  const [busy, setBusy] = useState(false);
  const [subiendo, setSubiendo] = useState(false);
  const [galeria, setGaleria] = useState(false);
  const [qFoto, setQFoto] = useState("");
  const [qProd, setQProd] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const guardado = useRef("");

  useEffect(() => { if (A && !p) { const x = A.portada || PORTADA_DEFAULT; setP(x); guardado.current = JSON.stringify(x); } }, [A, p]);
  const disponibles = useMemo(() => productos.filter((x) => x.disponible && x.imagenes.length), [productos]);
  const marcas = useMemo(() => [...new Set(disponibles.map((x) => x.marca))].sort(), [disponibles]);
  const fotos = useMemo(() => disponibles.slice(0, 8).map((x) => x.imagenes[0]), [disponibles]);
  // productos con TU precio de venta (lo que verá el cliente en las diapositivas de promos y producto)
  const conPrecio = useMemo(() => (A ? disponibles.filter((x) => !A.ocultos?.includes(x.id)).map((x) => aplicarPrecios(x, A)) : []), [disponibles, A]);
  const fotosFiltradas = useMemo(() => {
    const w = qFoto.toLowerCase().split(/\s+/).filter(Boolean);
    return disponibles.filter((x) => w.every((t) => `${x.nombre} ${x.marca}`.toLowerCase().includes(t))).slice(0, 30);
  }, [disponibles, qFoto]);
  if (!A || !p) return null;

  const cambios = JSON.stringify(p) !== guardado.current;
  const base = nuevaSlide({ id: "base", titulo: A.heroTitulo, texto: A.eslogan, boton: "Ver colección", tallas: true });
  const s = p.slides[sel];
  const set = (patch: Partial<Portada>) => setP({ ...p, ...patch });
  const setS = (patch: Partial<Slide>) => set({ slides: p.slides.map((x, k) => (k === sel ? { ...x, ...patch } : x)) });
  const plantilla = (t: TipoSlide) => { const x = TIPOS.find((y) => y[0] === t)!; return nuevaSlide({ tipo: t, ...x[4], ...(t === "figura" ? { imagen: A.mascota?.imagen || "/mascota.webp" } : {}) }); };
  const agregar = (sl = nuevaSlide()) => { set({ slides: [...p.slides, sl] }); setSel(p.slides.length); };
  const quitar = async (k: number) => {
    const img = p.slides[k].imagen;
    set({ slides: p.slides.filter((_, j) => j !== k) });
    setSel(Math.max(0, Math.min(sel, p.slides.length - 2)));
    if (img.startsWith("/media/hero/") && !p.slides.some((x, j) => j !== k && x.imagen === img)) {
      api(`/api/admin/hero?f=${encodeURIComponent(img.split("/").pop()!.split("?")[0])}`, undefined, "DELETE").catch(() => {});
    }
  };
  const subir = async (f?: File) => {
    if (!f || !s) return;
    setSubiendo(true);
    try { const fd = new FormData(); fd.append("imagen", f); const r = await api<{ url: string }>("/api/admin/hero", fd); setS({ imagen: r.url }); }
    catch (e) { toast((e as Error).message, "err"); }
    setSubiendo(false);
  };
  const guardar = async () => {
    setBusy(true);
    try { const a = await save({ portada: p }); setP(a.portada); guardado.current = JSON.stringify(a.portada); toast("Portada publicada en tu catálogo ✔"); }
    catch (e) { toast((e as Error).message, "err"); }
    setBusy(false);
  };
  const prodSel = s?.accion === "producto" ? productos.find((x) => x.id === s.valor) : undefined;
  const prodRes = qProd.trim() ? disponibles.filter((x) => x.nombre.toLowerCase().includes(qProd.toLowerCase())).slice(0, 6) : [];

  return (
    <Page title="Portada" sub="La primera imagen que ven tus clientes. Usa una sola foto o arma un carrusel con varias diapositivas, cada una con su texto y botón."
      actions={<div className="flex gap-2">
        {cambios && <Btn variant="ghost" onClick={() => { setP(JSON.parse(guardado.current)); setSel(0); }}><Undo2 size={16} />Descartar</Btn>}
        <Btn onClick={guardar} disabled={busy || !cambios}>{busy ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}Publicar portada</Btn>
      </div>}>

      {/* Vista previa en vivo */}
      <Card title="Vista previa" right={<div className="flex items-center gap-2">
        {p.slides.length > 1 && <Btn variant="ghost" className="!py-1.5" onClick={() => setPlay(!play)}>{play ? <Pause size={15} /> : <Play size={15} />}{play ? "Pausar" : "Ver carrusel"}</Btn>}
        <Segmented id="disp" value={disp} onChange={setDisp} options={[["movil", "📱 Móvil"], ["pc", "🖥️ PC"]]} />
      </div>}>
        <div className="grid place-items-center rounded-2xl bg-neutral-100 p-3 md:p-5">
          <motion.div layout transition={{ type: "spring", damping: 30, stiffness: 260 }}
            className={`w-full overflow-hidden ${disp === "movil" ? "max-w-[390px] rounded-[34px] border-[10px] border-neutral-900 bg-[var(--bg)] px-3 pb-3 shadow-2xl" : ""}`}
            style={{ "--ink": A.colorPrincipal, "--bg": A.colorFondo } as React.CSSProperties}>
            <Hero portada={p} base={base} fotos={fotos} fija={play ? undefined : (p.slides.length ? sel : 0)}
              onAccion={(x) => toast(`El botón lleva a: ${x.accion === "producto" ? "el producto elegido" : x.accion === "marca" ? `la marca ${x.valor}` : x.accion}`)}
              onTallas={() => toast("El botón lleva a la guía de tallas")}
              datos={{ productos: conPrecio, onProducto: (id) => toast(`Abre el producto: ${conPrecio.find((x) => x.id === id)?.nombre || id}`) }} />
          </motion.div>
        </div>
        {disp === "movil" && <p className="mt-2 text-center text-xs text-neutral-500">Así se ve en un celular</p>}
      </Card>

      <div className="grid gap-5 xl:grid-cols-[1fr_1.3fr]">
        <div>
          <Card title="Diseño">
            <div className="grid grid-cols-2 gap-3">
              {DISENOS.map(([v, t, d]) => (
                <motion.button key={v} whileTap={{ scale: 0.97 }} onClick={() => set({ diseno: v })}
                  className={`relative overflow-hidden rounded-2xl border-2 p-2 text-left transition ${p.diseno === v ? "border-neutral-900" : "border-neutral-200 hover:border-neutral-400"}`}>
                  <div className="h-20 overflow-hidden rounded-xl"><Mini d={v} /></div>
                  <b className="mt-2 block text-sm">{t}</b><small className="text-neutral-500">{d}</small>
                  {p.diseno === v && <motion.span layoutId="dis-ok" className="absolute right-3 top-3 grid size-6 place-items-center rounded-full bg-neutral-900 text-xs text-white">✓</motion.span>}
                </motion.button>
              ))}
            </div>
          </Card>
          <Card title="Tamaño y movimiento">
            <div className="grid gap-4">
              {p.diseno !== "compacto" && <Field label="Altura"><Segmented id="alt" value={p.altura} onChange={(v) => set({ altura: v })} options={[["normal", "Normal"], ["alta", "Alta"], ["pantalla", "Pantalla completa"]]} /></Field>}
              <Field label="Efecto al cambiar"><Segmented id="efe" value={p.efecto} onChange={(v) => set({ efecto: v })} options={[["deslizar", "Deslizar"], ["desvanecer", "Desvanecer"], ["zoom", "Zoom"]]} /></Field>
              <Field label={p.autoplay ? `Cambia sola cada ${p.autoplay} s` : "Cambio manual (el cliente desliza)"}>
                <input type="range" min={0} max={15} value={p.autoplay} onChange={(e) => set({ autoplay: +e.target.value })} className="w-full accent-neutral-900" />
              </Field>
            </div>
          </Card>
        </div>

        <Card title={`Diapositivas (${p.slides.length}/8)`}>
          <p className="mb-2 text-[12.5px] font-semibold text-neutral-500">Agregar diapositiva:</p>
          <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {TIPOS.map(([t, ic, nom, desc]) => (
              <motion.button key={t} whileTap={{ scale: 0.96 }} whileHover={{ y: -2 }} disabled={p.slides.length >= 8} onClick={() => agregar(plantilla(t))}
                className="rounded-2xl border border-neutral-200 bg-white p-3 text-left transition hover:border-neutral-900 disabled:opacity-40">
                <span className="text-2xl">{ic}</span><b className="mt-1 block text-[13px] leading-tight">{nom}</b><small className="text-[11.5px] leading-tight text-neutral-500">{desc}</small>
              </motion.button>
            ))}
          </div>
          {!p.slides.length ? (
            <div className="grid place-items-center gap-3 rounded-2xl bg-neutral-50 p-8 text-center">
              <Sparkles className="text-neutral-400" />
              <p className="max-w-sm text-sm text-neutral-600">Ahora usas la portada simple: el título y eslogan de <b>Mi negocio</b> con la foto de un producto. Agrega diapositivas para elegir tus fotos o hacer un carrusel.</p>
              <div className="flex flex-wrap justify-center gap-2">
                <Btn onClick={() => agregar({ ...base, id: nuevaSlide().id })}><Plus size={16} />Empezar con la portada actual</Btn>
                <Btn variant="ghost" onClick={() => { set({ slides: [{ ...base, id: nuevaSlide().id }, plantilla("promos"), plantilla("producto"), plantilla("figura")] }); setSel(0); }}><Sparkles size={15} />Carrusel completo listo</Btn>
              </div>
            </div>
          ) : (
            <>
              <Reorder.Group axis="x" values={p.slides} onReorder={(v) => { const id = s?.id; set({ slides: v }); setSel(Math.max(0, v.findIndex((x) => x.id === id))); }}
                className="no-scrollbar mb-4 flex gap-2 overflow-x-auto pb-1">
                {p.slides.map((x, k) => (
                  <Reorder.Item key={x.id} value={x} className="shrink-0">
                    <button onClick={() => setSel(k)} className={`relative block h-20 w-32 overflow-hidden rounded-xl border-2 transition ${k === sel ? "border-neutral-900" : "border-transparent opacity-70 hover:opacity-100"}`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {(x.tipo || "foto") === "foto" || x.tipo === "figura"
                        ? <img src={x.imagen || fotos[k % Math.max(fotos.length, 1)]} alt="" draggable={false} className={`size-full ${x.tipo === "figura" ? "object-contain p-1" : "object-cover"}`} style={x.tipo === "figura" ? { background: x.fondo || "#111" } : undefined} />
                        : <span className="grid size-full place-items-center text-3xl" style={{ background: x.fondo || "#111" }}>{ICONO_TIPO[x.tipo]}</span>}
                      <span className="absolute inset-0 bg-black/35" />
                      <span className="absolute bottom-1.5 left-2 right-2 truncate text-left text-[11px] font-black uppercase leading-tight text-white">{x.titulo.split("\n").join(" ")}</span>
                      <span className="absolute left-1.5 top-1.5 grid size-5 place-items-center rounded-full bg-white text-[11px] font-bold">{k + 1}</span>
                      <GripVertical size={14} className="absolute right-1 top-1.5 text-white/80" />
                    </button>
                  </Reorder.Item>
                ))}
              </Reorder.Group>

              <AnimatePresence mode="wait">
                {s && (
                  <motion.div key={s.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="grid gap-4">
                    <Field label="Tipo de diapositiva">
                      <div className="flex flex-wrap gap-1.5">
                        {TIPOS.map(([t, ic, nom]) => (
                          <button key={t} onClick={() => setS({ tipo: t, ...(t !== "foto" && !s.fondo ? { fondo: TIPOS.find((y) => y[0] === t)![4].fondo } : {}), ...(t === "figura" && !s.imagen ? { imagen: A.mascota?.imagen || "/mascota.webp" } : {}), ...(t === "producto" ? { accion: "producto" as const } : {}) })}
                            className={`rounded-full border px-3 py-1.5 text-[13px] font-semibold transition ${(s.tipo || "foto") === t ? "border-neutral-900 bg-neutral-900 text-white" : "border-neutral-200 hover:border-neutral-400"}`}>{ic} {nom}</button>
                        ))}
                      </div>
                    </Field>
                    {(s.tipo || "foto") !== "foto" && (
                      <Field label="Color de fondo">
                        <div className="flex flex-wrap items-center gap-2">
                          {FONDOS.map((c) => <button key={c} onClick={() => setS({ fondo: c })} aria-label={c} style={{ background: c }}
                            className={`size-8 rounded-full border-2 transition ${s.fondo === c ? "scale-110 border-neutral-900 ring-2 ring-white ring-offset-2 ring-offset-neutral-900" : "border-neutral-200"}`} />)}
                          <input type="color" value={s.fondo || "#111111"} onChange={(e) => setS({ fondo: e.target.value })} className="size-8 cursor-pointer rounded-full" title="Otro color" />
                        </div>
                      </Field>
                    )}
                    {s.tipo === "promos" && <p className="rounded-xl bg-amber-50 px-3 py-2 text-[12.5px] text-amber-900">🔥 Se arma sola con los <b>{conPrecio.filter((x) => x.precioAntes).length} productos en promo</b> (los 3 con más descuento). En el título y texto puedes usar <code>{"{descuento}"}</code> (el mayor %) y <code>{"{promos}"}</code> (cuántos hay). Si un día no hay promos, no se muestra.</p>}
                    {s.tipo === "producto" && (
                      <Field label={(() => { const x = conPrecio.find((y) => y.id === s.valor); return x ? `Producto: ${x.nombre} · ${"$" + x.precio.toLocaleString("es-CO")}` : "Producto (vacío = el de mayor descuento)"; })()}>
                        <div className="relative">
                          <input className={inputCls} value={qProd} onChange={(e) => setQProd(e.target.value)} placeholder="Buscar producto…" />
                          {prodRes.length > 0 && (
                            <ul className="absolute inset-x-0 top-12 z-20 overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
                              {prodRes.map((x) => <li key={x.id}><button onClick={() => { setS({ valor: x.id, accion: "producto" }); setQProd(""); }} className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-neutral-50">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={x.imagenes[0]} alt="" className="size-8 rounded-md object-cover" />{x.nombre}</button></li>)}
                            </ul>
                          )}
                        </div>
                        <small className="text-neutral-500">El título vacío usa el nombre del producto; el texto pequeño va arriba (ej. “Nuevo ingreso”).</small>
                      </Field>
                    )}
                    {((s.tipo || "foto") === "foto" || s.tipo === "figura") && <Field label={s.tipo === "figura" ? "Imagen del personaje (PNG sin fondo)" : "Imagen"}>
                      <div className="flex flex-wrap items-center gap-3">
                        <div className="relative h-20 w-32 overflow-hidden rounded-xl bg-neutral-100">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={s.imagen || fotos[sel % Math.max(fotos.length, 1)]} alt="" className={`size-full ${s.tipo === "figura" ? "object-contain p-1" : "object-cover"}`} style={s.tipo === "figura" ? { background: s.fondo || "#111" } : undefined} />
                          {!s.imagen && <span className="absolute inset-x-0 bottom-0 bg-black/60 py-0.5 text-center text-[10px] font-semibold text-white">Automática</span>}
                          {subiendo && <span className="absolute inset-0 grid place-items-center bg-white/70"><Loader2 className="animate-spin" /></span>}
                        </div>
                        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => { subir(e.target.files?.[0]); e.target.value = ""; }} />
                        <div className="flex flex-wrap gap-2">
                          <Btn variant="ghost" className="!py-2" onClick={() => input.current?.click()}><ImagePlus size={15} />Subir foto</Btn>
                          <Btn variant="ghost" className="!py-2" onClick={() => setGaleria(!galeria)}>Foto de un producto</Btn>
                          {s.tipo === "figura" && <Btn variant="ghost" className="!py-2" onClick={() => setS({ imagen: A.mascota?.imagen || "/mascota.webp" })}>🐻 Usar mi mascota</Btn>}
                          {s.imagen && s.tipo !== "figura" && <Btn variant="ghost" className="!py-2" onClick={() => setS({ imagen: "" })}>Automática</Btn>}
                        </div>
                      </div>
                      <p className="mt-1 text-xs text-neutral-500">{s.tipo === "figura" ? "Usa un PNG con fondo transparente (tu mascota, un tenis recortado, tu logo grande…). Flota animado sobre el color." : "Ideal horizontal, mínimo 1600 px de ancho. En celular se recorta al centro."}</p>
                    </Field>}
                    <AnimatePresence>
                      {galeria && ((s.tipo || "foto") === "foto" || s.tipo === "figura") && (
                        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                          <label className="mb-2 flex items-center gap-2 rounded-xl border border-neutral-200 px-3"><Search size={15} className="text-neutral-400" />
                            <input value={qFoto} onChange={(e) => setQFoto(e.target.value)} placeholder="Buscar producto…" className="h-10 flex-1 outline-none" /></label>
                          <div className="grid max-h-64 grid-cols-4 gap-2 overflow-y-auto sm:grid-cols-6">
                            {fotosFiltradas.flatMap((x) => x.imagenes.slice(0, 3).map((img) => (
                              <button key={img} onClick={() => { setS({ imagen: img }); setGaleria(false); }} title={x.nombre}
                                className={`aspect-square overflow-hidden rounded-lg border-2 ${s.imagen === img ? "border-neutral-900" : "border-transparent"}`}>
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={img} alt={x.nombre} className="size-full object-cover" loading="lazy" />
                              </button>
                            )))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field label="Título" hint="Enter = salto de línea"><textarea rows={2} className={inputCls} value={s.titulo} onChange={(e) => setS({ titulo: e.target.value })} /></Field>
                      <Field label="Texto pequeño"><textarea rows={2} className={inputCls} value={s.texto} onChange={(e) => setS({ texto: e.target.value })} placeholder="Opcional" /></Field>
                      <Field label="Texto del botón"><input className={inputCls} value={s.boton} onChange={(e) => setS({ boton: e.target.value })} placeholder="Vacío = sin botón" /></Field>
                      {s.tipo !== "producto" && <Field label="El botón lleva a">
                        <select className={inputCls} value={s.accion} onChange={(e) => setS({ accion: e.target.value as Slide["accion"], valor: "" })}>
                          <option value="tienda">Toda la tienda</option><option value="promo">Productos en promoción</option>
                          <option value="marca">Una marca</option><option value="producto">Un producto</option><option value="tallas">Guía de tallas</option>
                        </select>
                      </Field>}
                      {s.accion === "marca" && (
                        <Field label="Marca"><select className={inputCls} value={s.valor} onChange={(e) => setS({ valor: e.target.value })}>
                          <option value="">Elige…</option>{marcas.map((m) => <option key={m}>{m}</option>)}</select></Field>
                      )}
                      {s.accion === "producto" && s.tipo !== "producto" && (
                        <Field label={prodSel ? `Producto: ${prodSel.nombre}` : "Producto"}>
                          <div className="relative">
                            <input className={inputCls} value={qProd} onChange={(e) => setQProd(e.target.value)} placeholder="Buscar producto…" />
                            {prodRes.length > 0 && (
                              <ul className="absolute inset-x-0 top-12 z-20 overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
                                {prodRes.map((x) => <li key={x.id}><button onClick={() => { setS({ valor: x.id }); setQProd(""); }} className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-neutral-50">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img src={x.imagenes[0]} alt="" className="size-8 rounded-md object-cover" />{x.nombre}</button></li>)}
                              </ul>
                            )}
                          </div>
                        </Field>
                      )}
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field label="Alinear texto"><Segmented id="ali" value={s.alinear} onChange={(v) => setS({ alinear: v })} options={[["izq", "Izquierda"], ["centro", "Centro"], ["der", "Derecha"]]} /></Field>
                      {(s.tipo || "foto") === "foto" && <Field label={`Oscurecer foto: ${s.oscuro}%`}><input type="range" min={0} max={90} value={s.oscuro} onChange={(e) => setS({ oscuro: +e.target.value })} className="w-full accent-neutral-900" /></Field>}
                    </div>
                    {(s.tipo || "foto") === "foto" && <Switch on={s.tallas} onChange={(v) => setS({ tallas: v })} label="Mostrar botón “¿Cuál es mi talla?”" />}
                    <div className="flex flex-wrap gap-2 border-t border-neutral-100 pt-4">
                      <Btn variant="ghost" onClick={() => agregar({ ...s, id: nuevaSlide().id })} disabled={p.slides.length >= 8}><Copy size={15} />Duplicar</Btn>
                      <Btn variant="red" onClick={() => quitar(sel)}><Trash2 size={15} />Eliminar diapositiva</Btn>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </>
          )}
        </Card>
      </div>
      {cambios && (
        <motion.div initial={{ y: 80 }} animate={{ y: 0 }} className="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-2xl bg-neutral-900 py-2 pl-5 pr-2 text-sm text-white shadow-2xl">
          Tienes cambios sin publicar
          <Btn variant="green" onClick={guardar} disabled={busy}>{busy ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}Publicar</Btn>
        </motion.div>
      )}
    </Page>
  );
}
