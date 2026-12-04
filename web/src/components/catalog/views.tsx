"use client";
import { AnimatePresence, motion } from "motion/react";
import { Camera, MessageCircle, Ruler, Search, ShoppingBag, Home as HomeIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { useCart } from "@/lib/cart";
import { cmTxt, norm, pct, waUrl } from "@/lib/format";
import type { Producto } from "@/lib/types";
import { useCatalog } from "./context";
import { ProductCard } from "./ProductCard";

const ICONS: Record<string, typeof Ruler> = { ruler: Ruler, camera: Camera, chat: MessageCircle, bag: ShoppingBag, home: HomeIcon };

export function countBrands(list: Producto[]) {
  const m: Record<string, number> = {};
  list.forEach((p) => (m[p.marca] = (m[p.marca] || 0) + 1));
  return Object.entries(m).sort((a, b) => b[1] - a[1]);
}

function Rail({ items }: { items: Producto[] }) {
  return (
    <div className="no-scrollbar -mx-4 grid snap-x snap-mandatory auto-cols-[46%] grid-flow-col gap-3 overflow-x-auto px-4 pb-2 md:auto-cols-[23%]">
      {items.map((p, i) => <div key={p.id} className="snap-start"><ProductCard p={p} i={i} /></div>)}
    </div>
  );
}
function Head({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <div className="mb-3 mt-8 flex items-baseline justify-between">
      <h2 className="font-display text-[21px] font-extrabold uppercase tracking-wide">{title}</h2>
      {action && <button onClick={onAction} className="text-[13px] font-semibold underline underline-offset-4">{action}</button>}
    </div>
  );
}

// ---------- INICIO ----------
export function HomeView() {
  const { productos, A, go } = useCatalog();
  const avail = useMemo(() => productos.filter((p) => p.disponible), [productos]);
  const hero = avail.find((p) => p.imagenes.length) || productos[0];
  const promo = useMemo(() => avail.filter((p) => p.precioAntes).sort((a, b) => pct(b) - pct(a)).slice(0, 12), [avail]);
  const brands = countBrands(avail);
  const lines = (A.heroTitulo || "").split("\n");
  return (
    <div>
      <section className="relative mt-3.5 flex min-h-[470px] items-end overflow-hidden rounded-[22px] bg-[#d8d2c6] md:min-h-[540px]">
        {hero && (
          <motion.img src={hero.imagenes[0]} alt="" className="absolute inset-0 size-full object-cover"
            initial={{ scale: 1.15 }} animate={{ scale: 1 }} transition={{ duration: 1.6, ease: [0.2, 0.7, 0.3, 1] }} />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-black/10 to-black/70" />
        <div className="relative w-full max-w-md p-6 text-white">
          <h1 className="font-display text-[46px] font-black leading-[0.95] md:text-7xl">
            {lines.map((l, i) => (
              <motion.span key={i} className="block" initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.2 + i * 0.12, duration: 0.6, ease: [0.2, 0.7, 0.3, 1] }}>{l}</motion.span>
            ))}
          </h1>
          <motion.p className="mb-5 mt-2 opacity-90" initial={{ opacity: 0 }} animate={{ opacity: 0.9 }} transition={{ delay: 0.5 }}>{A.eslogan}</motion.p>
          <motion.div className="grid gap-2.5" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.6 }}>
            <button onClick={() => go("shop")} className="h-[50px] rounded-xl bg-ink font-semibold text-white transition active:scale-[.98]">Ver colección</button>
            <button onClick={() => go("sizes")} className="h-[50px] rounded-xl border-[1.5px] border-white font-semibold transition active:scale-[.98]">¿Cuál es mi talla?</button>
          </motion.div>
        </div>
      </section>

      <Head title="Lo más nuevo" action="Ver todo →" onAction={() => go("shop")} />
      <Rail items={avail.slice(0, 12)} />
      {promo.length > 0 && <>
        <Head title="🔥 En promoción" action="Ver todo →" onAction={() => go("shop", { promo: true })} />
        <Rail items={promo} />
      </>}
      <Head title="Marcas" />
      <div className="grid grid-cols-3 gap-2.5 md:grid-cols-6">
        {brands.map(([b, n], i) => (
          <motion.button key={b} onClick={() => go("shop", { brand: b })}
            initial={{ opacity: 0, scale: 0.9 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }}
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
            <motion.div key={i} initial={{ opacity: 0, x: -16 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }}
              className="flex items-center gap-3.5 rounded-2xl border border-line bg-card p-3.5">
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-soft"><I size={20} /></span>
              <p><strong className="block text-sm">{b.titulo}</strong><span className="text-[13px] text-muted">{b.texto}</span></p>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

// ---------- TIENDA ----------
export type ShopFilters = { q: string; brand: string; stock: boolean; promo: boolean; sort: string };
export function ShopView({ f, setF }: { f: ShopFilters; setF: (p: Partial<ShopFilters>) => void }) {
  const { productos, A } = useCatalog();
  const miTalla = useCart((s) => s.miTalla);
  const setMiTalla = useCart((s) => s.setMiTalla);
  const [limit, setLimit] = useState(24);
  const brands = useMemo(() => countBrands(productos.filter((p) => p.disponible)), [productos]);

  const list = useMemo(() => {
    const words = norm(f.q).split(/\s+/).filter(Boolean);
    let l = productos.filter((p) => {
      if (f.stock && !p.disponible) return false;
      if (f.promo && !p.precioAntes) return false;
      if (f.brand && p.marca !== f.brand) return false;
      if (miTalla && !p.tallas.some((t) => t.talla === miTalla && t.stock > 0)) return false;
      if (words.length) { const h = norm(`${p.nombre} ${p.marca} ${p.modelo}`); if (!words.every((w) => h.includes(w))) return false; }
      return true;
    });
    if (f.sort === "low") l = [...l].sort((a, b) => a.precio - b.precio);
    if (f.sort === "high") l = [...l].sort((a, b) => b.precio - a.precio);
    if (f.sort === "off") l = [...l].sort((a, b) => pct(b) - pct(a));
    if (f.sort === "az") l = [...l].sort((a, b) => a.nombre.localeCompare(b.nombre));
    return l;
  }, [productos, f, miTalla]);

  const Chip = ({ on, children, onClick, id }: { on: boolean; children: React.ReactNode; onClick: () => void; id: string }) => (
    <button onClick={onClick} className={`relative flex-none rounded-full border px-3.5 py-2 text-[12.5px] font-semibold whitespace-nowrap transition-colors ${on ? "border-ink text-white" : "border-line bg-card"}`}>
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
        <h2 className="mb-3.5 mt-5 font-display text-[21px] font-extrabold uppercase tracking-wide">Catálogo</h2>
        <label className="mb-2.5 flex items-center gap-2 rounded-xl border border-line bg-card px-3 focus-within:border-ink">
          <Search size={19} className="text-muted" />
          <input id="buscar" type="search" value={f.q} onChange={(e) => { setF({ q: e.target.value }); setLimit(24); }}
            placeholder="Buscar referencia, marca, color…" className="h-11 flex-1 bg-transparent text-[15px] outline-none" />
        </label>
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
          <Chip id="brand" on={!f.brand} onClick={() => setF({ brand: "" })}>Todas</Chip>
          {brands.map(([b]) => <Chip id="brand" key={b} on={f.brand === b} onClick={() => { setF({ brand: b }); setLimit(24); }}>{b}</Chip>)}
        </div>
        <div className="mt-1.5 flex items-center gap-2.5">
          <span className="flex-none text-[11px] font-bold uppercase tracking-widest">Mi talla</span>
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
            {A.tablaTallas.map(([t]) => (
              <Chip id="size" key={t} on={miTalla === t} onClick={() => { setMiTalla(miTalla === t ? null : t); setLimit(24); }}>{t}</Chip>
            ))}
          </div>
        </div>
        <div className="mt-2.5 flex flex-wrap items-center gap-3.5">
          <Toggle on={f.stock} label="Solo disponibles" onClick={() => setF({ stock: !f.stock })} />
          <Toggle on={f.promo} label="Promo" onClick={() => setF({ promo: !f.promo })} />
          <select value={f.sort} onChange={(e) => setF({ sort: e.target.value })} className="ml-auto rounded-lg border border-line bg-card px-2.5 py-1.5 text-[13px]">
            <option value="new">Más nuevos</option><option value="off">Mayor descuento</option>
            <option value="low">Menor precio</option><option value="high">Mayor precio</option><option value="az">A–Z</option>
          </select>
        </div>
        <motion.p key={list.length} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="mb-1 mt-2.5 text-[12.5px] text-muted">
          {list.length} referencia{list.length === 1 ? "" : "s"}{miTalla ? ` en talla ${miTalla}` : ""}
        </motion.p>
      </div>
      {list.length ? (
        <motion.div layout className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 lg:grid-cols-4">
          <AnimatePresence mode="popLayout">
            {list.slice(0, limit).map((p, i) => <ProductCard key={p.id} p={p} i={i} />)}
          </AnimatePresence>
        </motion.div>
      ) : (
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="py-14 text-center text-muted">
          No hay referencias con esos filtros.<br />Prueba con otra talla o marca.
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
export function SizesView() {
  const { A, go, toast } = useCatalog();
  const setMiTalla = useCart((s) => s.setMiTalla);
  const [cm, setCm] = useState("");
  const val = parseFloat(cm.replace(",", "."));
  const sug = val ? A.tablaTallas.find(([, c]) => c >= val - 0.05)?.[0] ?? null : null;
  const vals = A.tablaTallas.map((r) => r[1]);
  const min = Math.min(...vals), max = Math.max(...vals);
  return (
    <div className="mx-auto max-w-xl">
      <h2 className="mb-3.5 mt-5 font-display text-[21px] font-extrabold uppercase tracking-wide">Guía de tallas</h2>
      <div className="rounded-2xl border border-line bg-card p-5">
        <ol className="mb-3.5 list-decimal pl-5 text-sm leading-relaxed">
          <li>Pon tu pie descalzo sobre una hoja, contra la pared.</li>
          <li>Marca la punta del dedo más largo y mide del talón a la marca.</li>
          <li>Escribe los centímetros y te decimos tu talla.</li>
        </ol>
        <div className="flex items-center gap-2.5">
          <input type="number" inputMode="decimal" step="0.1" value={cm} onChange={(e) => setCm(e.target.value)} placeholder="Ej: 24.5"
            className="h-13 flex-1 rounded-xl border-[1.5px] border-ink px-3.5 text-xl font-bold outline-none" />
          <b>cm</b>
        </div>
        <AnimatePresence mode="wait">
          {val > 0 && (
            <motion.div key={sug ?? "none"} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-3 text-[15px]">
              {sug ? (
                <div className="flex flex-wrap items-center gap-3">
                  <span>Tu talla recomendada es</span>
                  <motion.b initial={{ scale: 0.5 }} animate={{ scale: 1 }} transition={{ type: "spring" }} className="grid size-12 place-items-center rounded-xl bg-ink text-xl text-white">{sug}</motion.b>
                  <button onClick={() => { setMiTalla(sug); toast(`Talla ${sug} guardada ✔`); go("shop"); }} className="font-semibold underline underline-offset-4">Ver tenis en mi talla →</button>
                </div>
              ) : "Esa medida está fuera de nuestra tabla. Escríbenos y te asesoramos."}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <table className="my-4 w-full overflow-hidden rounded-2xl bg-card">
        <thead><tr className="bg-ink text-left text-[11.5px] uppercase tracking-wider text-white"><th className="p-3">Talla (COL)</th><th className="p-3">Plantilla</th><th /></tr></thead>
        <tbody>
          {A.tablaTallas.map(([t, c]) => (
            <tr key={t} className={`border-b border-line font-semibold transition-colors ${t === sug ? "bg-[#fff1c9]" : ""}`}>
              <td className="p-3">{t}</td><td className="p-3">{cmTxt(c)}</td>
              <td className="p-3 text-right"><motion.span className="inline-block h-1.5 rounded bg-ink" initial={{ width: 0 }} whileInView={{ width: 30 + ((c - min) / (max - min || 1)) * 70 }} viewport={{ once: true }} /></td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-[12.5px] text-muted">Si estás entre dos tallas, elige la mayor. ¿Dudas?{" "}
        <a className="font-semibold text-ink" href={waUrl(A.whatsapp, "¡Hola! Necesito ayuda para elegir mi talla 👟")} target="_blank" rel="noopener">Escríbenos por WhatsApp</a>.</p>
    </div>
  );
}
