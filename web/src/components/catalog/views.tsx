"use client";
import { AnimatePresence, motion } from "motion/react";
import { Camera, MessageCircle, Ruler, Search, ShoppingBag, Home as HomeIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { useCart } from "@/lib/cart";
import { cmTxt, norm, pct, waUrl } from "@/lib/format";
import type { Producto } from "@/lib/types";
import { useCatalog } from "./context";
import { mezclar, useSemillaVisita } from "./mezcla";
import { Hero } from "./Hero";
import { nuevaSlide, PORTADA_DEFAULT, type Slide } from "@/lib/portada";
import { ProductCard } from "./ProductCard";
import { FilaDesliza } from "./FilaDesliza";
import { ComoMedir, ejemploTabla } from "./ComoMedir";
import { RedesSociales } from "./RedesSociales";
import { PieTienda } from "./LinkPoliticas";
import { tallaPara } from "@/lib/guiaTalla";
import { slugCiudad, unirCiudades } from "@/lib/seo";

const ICONS: Record<string, typeof Ruler> = { ruler: Ruler, camera: Camera, chat: MessageCircle, bag: ShoppingBag, home: HomeIcon };

export function countBrands(list: Producto[]) {
  const m: Record<string, number> = {};
  list.forEach((p) => (m[p.marca] = (m[p.marca] || 0) + 1));
  return Object.entries(m).sort((a, b) => b[1] - a[1]);
}

export function Rail({ items }: { items: Producto[] }) {
  return (
    <div className="no-scrollbar -mx-4 grid snap-x snap-proximity auto-cols-[46%] grid-flow-col gap-3 overflow-x-auto overscroll-x-contain scroll-px-4 px-4 pb-2 md:auto-cols-[23%]">
      {items.map((p, i) => <div key={p.id} className="snap-start"><ProductCard p={p} i={i} /></div>)}
    </div>
  );
}
export function Head({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <div className="mb-3 mt-8 flex items-baseline justify-between">
      <h2 className="font-display text-[21px] font-extrabold uppercase tracking-wide">{title}</h2>
      {action && <button onClick={onAction} className="text-[13px] font-semibold underline underline-offset-4">{action}</button>}
    </div>
  );
}

// ---------- INICIO ----------
export function HomeView() {
  const { productos, A, go, openProduct, ciudad } = useCatalog();
  const avail = useMemo(() => productos.filter((p) => p.disponible), [productos]);
  const fotos = useMemo(() => avail.filter((p) => p.imagenes.length).slice(0, 8).map((p) => p.imagenes[0]), [avail]);
  const accion = (sl: Slide) => {
    if (sl.accion === "promo") go("shop", { promo: true });
    else if (sl.accion === "tallas") go("sizes");
    else if (sl.accion === "marca") go("shop", { brand: sl.valor });
    else if (sl.accion === "producto" && sl.valor) openProduct(sl.valor);
    else go("shop");
  };
  // Lo más nuevo: primero lo agregado en los últimos 30 días (lo más reciente adelante), y el resto cambia en cada visita
  const semilla = useSemillaVisita();
  const nuevos = useMemo(() => {
    const desde = new Date(Date.now() - 30 * 864e5).toISOString();
    const recientes = avail.filter((p) => p.nuevo && p.nuevo >= desde).sort((a, b) => b.nuevo!.localeCompare(a.nuevo!)).slice(0, 8);
    const ya = new Set(recientes.map((p) => p.id));
    return [...recientes, ...mezclar(avail.filter((p) => !ya.has(p.id)), semilla)].slice(0, 12);
  }, [avail, semilla]);
  const promo = useMemo(() => avail.filter((p) => p.precioAntes).sort((a, b) => pct(b) - pct(a)).slice(0, 12), [avail]);
  const brands = countBrands(avail);
  return (
    <div>
      {ciudad ? <h1 className="mb-3 mt-4 font-display text-[22px] font-extrabold uppercase tracking-wide">Tenis en {ciudad}</h1>
        : <h1 className="sr-only">{A.nombre}: tenis{A.seo?.ciudades?.length ? ` en ${unirCiudades(A.seo.ciudades)}` : ""}</h1>}
      <Hero portada={A.portada || PORTADA_DEFAULT} fotos={fotos} onTallas={() => go("sizes")} onAccion={accion} datos={{ productos, onProducto: openProduct }}
        base={nuevaSlide({ id: "base", titulo: A.heroTitulo, texto: A.eslogan, boton: "Ver colección", tallas: true })} />

      {A.guiaTalla?.banner && <BannerTalla />}
      <Head title="Lo más nuevo" action="Ver todo →" onAction={() => go("shop")} />
      <Rail items={nuevos} />
      {promo.length > 0 && <>
        <Head title="🔥 En promoción" action="Ver todo →" onAction={() => go("shop", { promo: true })} />
        <Rail items={promo} />
      </>}
      <Head title="Marcas" />
      <div className="grid grid-cols-3 gap-2.5 md:grid-cols-6">
        {brands.map(([b, n], i) => (
          <motion.button key={b} onClick={() => go("shop", { brand: b })}
            initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}
            transition={{ delay: i * 0.03 }} whileHover={{ y: -3 }} whileTap={{ scale: 0.95 }}
            className="rounded-2xl border border-line bg-card px-1.5 py-4 font-display text-[12.5px] font-extrabold uppercase tracking-wider">
            {b}<small className="mt-0.5 block font-sans font-medium normal-case tracking-normal text-muted">{n} ref.</small>
          </motion.button>
        ))}
      </div>
      <div className="mb-3 mt-8 grid gap-2.5 md:grid-cols-3">
        {A.beneficios.map((b, i) => {
          const I = ICONS[b.icono] || MessageCircle;
          return (
            <motion.div key={i} initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }}
              className="flex items-center gap-3.5 rounded-2xl border border-line bg-card p-3.5">
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-soft"><I size={20} /></span>
              <p><strong className="block text-sm">{b.titulo}</strong><span className="text-[13px] text-muted">{b.texto}</span></p>
            </motion.div>
          );
        })}
      </div>
      <TextoSeo />
      <RedesSociales />
      <PieTienda />
    </div>
  );
}

/** Texto visible para Google (y útil para el cliente): ciudades, marcas, cómo pedir. Con links a cada ciudad. */
function TextoSeo() {
  const { A, productos, ciudad } = useCatalog();
  const ciudades = A.seo?.ciudades || [];
  if (!ciudades.length) return null;
  const donde = ciudad || unirCiudades(ciudades);
  const marcas = countBrands(productos.filter((p) => p.disponible)).slice(0, 6).map(([m]) => m);
  const listaMarcas = marcas.length > 1 ? `${marcas.slice(0, -1).join(", ")} y ${marcas[marcas.length - 1]}` : marcas[0] || "";
  return (
    <section className="mt-8 rounded-3xl border border-line bg-card p-5">
      <h2 className="font-display text-[19px] font-extrabold uppercase tracking-wide">Tienda de tenis en {donde}</h2>
      <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
        En <b className="text-ink">{A.nombre}</b> encuentras tenis {listaMarcas} con fotos reales, tallas del 33 al 43 y promociones
        todas las semanas. Haces tu pedido en minutos por WhatsApp{A.whatsappVisible ? ` (${A.whatsappVisible})` : ""} y te lo llevamos a domicilio en {donde}.
      </p>
      {ciudades.length > 1 && (
        <nav aria-label="Tenis por ciudad" className="mt-3 flex flex-wrap gap-2">
          {ciudades.map((c) => (
            <a key={c} href={`/tenis/${slugCiudad(c)}`} className={`rounded-full border px-3 py-1.5 text-[12.5px] font-semibold ${c === ciudad ? "border-ink bg-ink text-white" : "border-line"}`}>Tenis en {c}</a>
          ))}
        </nav>
      )}
    </section>
  );
}

// ---------- TIENDA ----------
export type ShopFilters = { q: string; brand: string; cat: string; gen: string; stock: boolean; promo: boolean; sort: string; uno1?: boolean };
const GENEROS: [string, string][] = [["mujer", "Mujer"], ["hombre", "Hombre"], ["unisex", "Unisex"]];
export function ShopView({ f, setF }: { f: ShopFilters; setF: (p: Partial<ShopFilters>) => void }) {
  const { productos, A, catalogo, uni } = useCatalog();
  const tenis = catalogo.tipo === "tenis";
  const tallasFiltro = tenis ? A.tablaTallas.map(([t]) => t) : catalogo.tallas;
  const cats = useMemo(() => catalogo.categorias.filter((c) => productos.some((p) => p.categoria === c)), [catalogo.categorias, productos]);
  const miTalla = useCart((s) => s.miTalla);
  const setMiTalla = useCart((s) => s.setMiTalla);
  const [limit, setLimit] = useState(24);
  const semilla = useSemillaVisita();
  const brands = useMemo(() => countBrands(productos.filter((p) => p.disponible)), [productos]);
  const hayUno1 = useMemo(() => productos.some((p) => p.uno1), [productos]);
  const generos = useMemo(() => GENEROS.filter(([g]) => productos.some((p) => p.genero === g)), [productos]);

  const list = useMemo(() => {
    const words = norm(f.q).split(/\s+/).filter(Boolean);
    let l = productos.filter((p) => {
      if (f.stock && !p.disponible) return false;
      if (f.promo && !p.precioAntes) return false;
      if (f.uno1 && !p.uno1) return false;
      if (f.brand && p.marca !== f.brand) return false;
      if (f.cat && p.categoria !== f.cat) return false;
      // Mujer y Hombre incluyen lo unisex; Unisex muestra solo lo unisex
      if (f.gen && p.genero !== f.gen && !(f.gen !== "unisex" && p.genero === "unisex")) return false;
      if (miTalla && !p.tallas.some((t) => t.talla === miTalla && t.stock > 0)) return false;
      if (words.length) { const h = norm(`${p.nombre} ${p.marca} ${p.modelo} ${p.categoria || ""}`); if (!words.every((w) => h.includes(w))) return false; }
      return true;
    });
    if (f.sort === "mix") l = mezclar(l, semilla);
    if (f.sort === "new") l = [...l].sort((a, b) => (b.nuevo || "").localeCompare(a.nuevo || ""));
    if (f.sort === "low") l = [...l].sort((a, b) => a.precio - b.precio);
    if (f.sort === "high") l = [...l].sort((a, b) => b.precio - a.precio);
    if (f.sort === "off") l = [...l].sort((a, b) => pct(b) - pct(a));
    if (f.sort === "az") l = [...l].sort((a, b) => a.nombre.localeCompare(b.nombre));
    return l;
  }, [productos, f, miTalla, semilla]);

  const Chip = ({ on, children, onClick, id }: { on: boolean; children: React.ReactNode; onClick: () => void; id: string }) => (
    <button onClick={onClick} data-on={on} className={`relative flex-none rounded-full border px-3.5 py-2 text-[12.5px] font-semibold whitespace-nowrap transition-colors ${on ? "border-ink text-white" : "border-line bg-card"}`}>
      {on && <motion.span layoutId={id} className="absolute inset-0 rounded-full bg-ink" transition={{ type: "spring", damping: 25, stiffness: 350 }} />}
      <span className="relative">{children}</span>
    </button>
  );
  const Toggle = ({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) => (
    <button onClick={onClick} className="flex items-center gap-2 text-[13px] font-medium">
      <span className={`relative h-5 w-[34px] rounded-full transition-colors ${on ? "bg-ink" : "bg-[#ccc6ba]"}`}>
        <motion.span className="absolute top-0.5 size-4 rounded-full bg-white shadow" animate={{ left: on ? 16 : 2 }} transition={{ type: "spring", stiffness: 500, damping: 30 }} />
      </span>{label}
    </button>
  );

  return (
    <div>
      <div className="bg-bg pb-1.5 md:sticky md:top-[61px] md:z-10">
        <h2 className="mb-3.5 mt-5 font-display text-[21px] font-extrabold uppercase tracking-wide">{tenis ? "Catálogo" : catalogo.nombre}</h2>
        <label className="mb-2.5 flex items-center gap-2 rounded-xl border border-line bg-card px-3 focus-within:border-ink">
          <Search size={19} className="text-muted" />
          <input id="buscar" type="search" value={f.q} onChange={(e) => { setF({ q: e.target.value }); setLimit(24); }}
            placeholder={tenis ? "Buscar referencia, marca, color…" : "Buscar producto, marca, color…"} className="h-11 flex-1 bg-transparent text-[15px] outline-none" />
        </label>
        {(generos.length > 1 || (generos.length === 1 && generos[0][0] !== "unisex")) && (
          <div className="no-scrollbar mb-1 flex gap-1.5 overflow-x-auto pb-1">
            <Chip id="gen" on={!f.gen} onClick={() => setF({ gen: "" })}>Todos</Chip>
            {generos.map(([g, t]) => <Chip id="gen" key={g} on={f.gen === g} onClick={() => { setF({ gen: f.gen === g ? "" : g }); setLimit(24); }}>{t}</Chip>)}
          </div>
        )}
        {cats.length > 0 && (
          <div className="no-scrollbar mb-1 flex gap-1.5 overflow-x-auto pb-1">
            <Chip id="cat" on={!f.cat} onClick={() => setF({ cat: "" })}>Todo</Chip>
            {cats.map((c) => <Chip id="cat" key={c} on={f.cat === c} onClick={() => { setF({ cat: c }); setLimit(24); }}>{c}</Chip>)}
          </div>
        )}
        {brands.length > 1 && <FilaDesliza total={brands.length} seleccion={f.brand} etiqueta="Ver marcas">
          <Chip id="brand" on={!f.brand} onClick={() => setF({ brand: "" })}>Todas</Chip>
          {brands.map(([b, n]) => <Chip id="brand" key={b} on={f.brand === b} onClick={() => { setF({ brand: f.brand === b ? "" : b }); setLimit(24); }}>{b}<span className="ml-1 text-[11px] opacity-50">{n}</span></Chip>)}
        </FilaDesliza>}
        {tallasFiltro.length > 0 && <div className="mt-1.5 flex items-center gap-2.5">
          <span className="flex-none text-[11px] font-bold uppercase tracking-widest">Mi talla</span>
          <div className="min-w-0 flex-1"><FilaDesliza seleccion={miTalla || ""} etiqueta="Ver tallas">
            {tallasFiltro.map((t) => (
              <Chip id="size" key={t} on={miTalla === t} onClick={() => { setMiTalla(miTalla === t ? null : t); setLimit(24); }}>{t}</Chip>
            ))}
          </FilaDesliza></div>
        </div>}
        <div className="mt-2.5 flex flex-wrap items-center gap-3.5">
          <Toggle on={f.stock} label="Solo disponibles" onClick={() => setF({ stock: !f.stock })} />
          <Toggle on={f.promo} label="Promo" onClick={() => setF({ promo: !f.promo })} />
          {hayUno1 && <Toggle on={!!f.uno1} label="1.1" onClick={() => { setF({ uno1: !f.uno1 }); setLimit(24); }} />}
          <select value={f.sort} onChange={(e) => setF({ sort: e.target.value })} className="ml-auto rounded-lg border border-line bg-card px-2.5 py-1.5 text-[13px]">
            <option value="mix">Para ti</option><option value="new">Más nuevos</option><option value="off">Mayor descuento</option>
            <option value="low">Menor precio</option><option value="high">Mayor precio</option><option value="az">A–Z</option>
          </select>
        </div>
        <motion.p key={list.length} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="mb-1 mt-2.5 text-[12.5px] text-muted">
          {tenis ? `${list.length} referencia${list.length === 1 ? "" : "s"}` : uni(list.length)}{miTalla ? ` en talla ${miTalla}` : ""}
        </motion.p>
      </div>
      {list.length ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 lg:grid-cols-4">
          {list.slice(0, limit).map((p, i) => <ProductCard key={p.id} p={p} i={i} />)}
        </div>
      ) : (
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="py-14 text-center text-muted">
          No hay productos con esos filtros.<br />Prueba con otra talla, categoría o marca.
        </motion.p>
      )}
      {list.length > limit && (
        <button onClick={() => setLimit(limit + 24)} className="mx-auto mt-5 block h-[50px] w-full max-w-[300px] rounded-xl border-[1.5px] border-ink font-semibold active:scale-[.98] transition">
          Ver más ({list.length - limit})
        </button>
      )}
    </div>
  );
}

// ---------- TALLAS ----------
/** Banner del inicio: "¿No sabes tu talla?" con la animación en pequeño */
function BannerTalla() {
  const { A, go } = useCatalog();
  const g = A.guiaTalla, ej = ejemploTabla(A.tablaTallas);
  return (
    <motion.button onClick={() => go("sizes")} initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}
      whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}
      className="mt-6 grid w-full grid-cols-[1fr_auto] items-center gap-3 overflow-hidden rounded-3xl bg-ink p-4 text-left text-white md:p-5">
      <span>
        <span className="mb-1.5 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-bold uppercase tracking-widest"><Ruler size={13} />Guía de tallas</span>
        <strong className="block font-display text-[20px] font-extrabold uppercase leading-tight md:text-2xl">{g.bannerTitulo}</strong>
        {g.bannerTexto && <span className="mt-1 block text-[13px] text-white/75 md:text-sm">{g.bannerTexto}</span>}
        <span className="mt-3 inline-flex h-10 items-center gap-1.5 rounded-xl bg-white px-4 text-[13.5px] font-bold text-ink">Medir mi talla →</span>
      </span>
      <span className="block w-[130px] rounded-2xl bg-[#efe9df] p-1 md:w-[220px]"><ComoMedir mini pasos={g.pasos} cm={ej.cm} talla={ej.talla} /></span>
    </motion.button>
  );
}

/** Escribe tus cm y te dice tu talla. Reutilizado en la guía y en la alerta antes de pedir. */
export function MedidorTalla({ onElegir, accion = "Ver tenis en mi talla →" }: { onElegir: (talla: string) => void; accion?: string }) {
  const { A } = useCatalog();
  const [cm, setCm] = useState("");
  const val = parseFloat(cm.replace(",", "."));
  const sug = tallaPara(A.tablaTallas, val);
  return (
    <div>
      <div className="flex items-center gap-2.5">
        <input type="number" inputMode="decimal" step="0.1" value={cm} onChange={(e) => setCm(e.target.value)} placeholder="¿Cuántos cm mide tu pie? Ej: 24.5"
          className="h-13 min-w-0 flex-1 rounded-xl border-[1.5px] border-ink bg-card px-3.5 text-lg font-bold outline-none placeholder:text-[14px] placeholder:font-medium" />
        <b>cm</b>
      </div>
      <AnimatePresence mode="wait">
        {val > 0 && (
          <motion.div key={sug ?? "none"} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-3 text-[15px]">
            {sug ? (
              <div className="flex flex-wrap items-center gap-3">
                <span>Tu talla recomendada es</span>
                <motion.b initial={{ scale: 0.5 }} animate={{ scale: 1 }} transition={{ type: "spring" }} className="grid size-12 place-items-center rounded-xl bg-ink text-xl text-white">{sug}</motion.b>
                <button onClick={() => onElegir(sug)} className="font-semibold underline underline-offset-4">{accion}</button>
              </div>
            ) : "Esa medida está fuera de nuestra tabla. Escríbenos y te asesoramos."}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function SizesView() {
  const { A, go, toast } = useCatalog();
  const setMiTalla = useCart((s) => s.setMiTalla);
  const miTalla = useCart((s) => s.miTalla);
  const g = A.guiaTalla, ej = ejemploTabla(A.tablaTallas);
  const vals = A.tablaTallas.map((r) => r[1]);
  const min = Math.min(...vals), max = Math.max(...vals);
  return (
    <div className="mx-auto max-w-xl md:max-w-none">
      <h2 className="mb-1 mt-5 font-display text-[21px] font-extrabold uppercase tracking-wide md:mt-8 md:text-[28px]">Guía de tallas</h2>
      <p className="mb-3.5 text-[13.5px] text-muted md:mb-6 md:text-[15px]">Mide tu pie en 1 minuto. Solo necesitas una hoja, un lápiz y una regla.</p>
      {/* En PC: animación y medidor a la izquierda, tabla a la derecha */}
      <div className="md:grid md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] md:items-start md:gap-8">
      <div className="md:sticky md:top-24">
      <ComoMedir pasos={g.pasos} cm={ej.cm} talla={ej.talla} className="mb-4 md:mb-0" />
      </div>
      <div>
      <div className="rounded-2xl border border-line bg-card p-5">
        <ol className="mb-3.5 list-decimal pl-5 text-sm leading-relaxed">
          {g.pasos.map((x, i) => <li key={i}>{x}</li>)}
          <li>Escribe los centímetros y te decimos tu talla.</li>
        </ol>
        <MedidorTalla onElegir={(t) => { setMiTalla(t); toast(`Talla ${t} guardada ✔`); go("shop"); }} />
      </div>
      <table className="my-4 w-full overflow-hidden rounded-2xl bg-card">
        <thead><tr className="bg-ink text-left text-[11.5px] uppercase tracking-wider text-white"><th className="p-3">Talla (COL)</th><th className="p-3">Plantilla</th><th /></tr></thead>
        <tbody>
          {A.tablaTallas.map(([t, c]) => (
            <tr key={t} className={`border-b border-line font-semibold transition-colors ${t === miTalla ? "bg-[#fff1c9]" : ""}`}>
              <td className="p-3">{t}</td><td className="p-3">{cmTxt(c)}</td>
              <td className="p-3 text-right"><motion.span className="inline-block h-1.5 rounded bg-ink" initial={{ width: 0 }} whileInView={{ width: 30 + ((c - min) / (max - min || 1)) * 70 }} viewport={{ once: true }} /></td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-[12.5px] text-muted">Si estás entre dos tallas, elige la mayor. ¿Dudas?{" "}
        <a className="font-semibold text-ink" href={waUrl(A.whatsapp, "¡Hola! Necesito ayuda para elegir mi talla 👟")} target="_blank" rel="noopener">Escríbenos por WhatsApp</a>.</p>
      </div>
      </div>
    </div>
  );
}
