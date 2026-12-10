"use client";
import { AnimatePresence, motion } from "motion/react";
import type { PreciosTienda } from "@/lib/preciosAdmin";
import { Grid2x2, Home, Ruler, Search, ShoppingBag } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useCart, usarBolsaDe } from "@/lib/cart";
import type { AjustesPublicos, CatalogoPublico, Producto } from "@/lib/types";
import { BagButton } from "./BagButton";
import { BagView } from "./BagView";
import { CatalogCtx, type Ctx, type View } from "./context";
import { FlyLayer, type FlyHandle } from "./FlyLayer";
import { AddedDrawer, BagBar, QuickAdd, Toasts } from "./Overlays";
import { ProductSheet } from "./ProductSheet";
import { useLatido } from "./useLatido";
import { FooterWeb } from "./FooterWeb";
import { CintaTemporada, coloresTemporada, DecoHeader, EfectosTemporada, useTemporada } from "./Festividad";
import { AvisoMensajes } from "./AvisoMensajes";
import { HomeView, ShopView, SizesView, type ShopFilters } from "./views";
import { Mascota } from "./Mascota";
import { HomeModa } from "./HomeModa";
import { SelectorCatalogos } from "./SelectorCatalogos";
import { Ruleta } from "./Ruleta";
import { capturarRefVendedor } from "@/lib/refCliente";

const HASH: Record<View, string> = { home: "", shop: "#tienda", sizes: "#tallas", bag: "#pedido" };
const fromHash = (h: string): View => (Object.entries(HASH).find(([, v]) => v && v === h)?.[0] as View) || "home";

export function CatalogApp({ productos, ajustes: A, catalogo, catalogos, initialProductId, ciudad, preciosTienda, master = false, vendedor }:
  { productos: Producto[]; ajustes: AjustesPublicos; catalogo: CatalogoPublico; catalogos: CatalogoPublico[]; initialProductId?: string; ciudad?: string; preciosTienda?: PreciosTienda | null; master?: boolean;
    /** ID del vendedor conectado: sus links para compartir llevan ?v=ID */ vendedor?: string }) {
  const tenis = catalogo.tipo === "tenis";
  const base = tenis ? "" : `/c/${catalogo.id}`;
  const raiz = base || "/";
  const uni = useCallback((n: number) => (tenis ? `${n} par${n === 1 ? "" : "es"}` : `${n} artículo${n === 1 ? "" : "s"}`), [tenis]);
  const byId = useMemo(() => Object.fromEntries(productos.map((p) => [p.id, p])), [productos]);
  const CM = useMemo(() => (tenis ? Object.fromEntries(A.tablaTallas) : {}) as Record<string, number>, [A.tablaTallas, tenis]);
  const [view, setView] = useState<View>("home");
  const [pid, setPid] = useState<string | null>(initialProductId && byId[initialProductId] ? initialProductId : null);
  const [quick, setQuick] = useState<string | null>(null);
  const [added, setAdded] = useState<{ id: string; talla: string; k: number } | null>(null);
  const [toasts, setToasts] = useState<{ k: number; msg: string }[]>([]);
  const [f, setFState] = useState<ShopFilters>({ q: "", brand: "", cat: "", gen: "", stock: true, promo: false, sort: "mix" });
  const fly = useRef<FlyHandle>(null);
  const add = useCart((s) => s.add);
  const doBump = useCart((s) => s.doBump);

  // Carrito guardado en el teléfono: se carga después de hidratar
  useEffect(() => { usarBolsaDe(catalogo.id); }, [catalogo.id]);
  useLatido(view, pid ? byId[pid]?.nombre || pid : null, (id) => byId[id]?.nombre);
  // Vista inicial desde el hash y navegación atrás/adelante
  useEffect(() => {
    setView(fromHash(location.hash));
    if (initialProductId) history.replaceState({ p: initialProductId, root: true }, "", location.href);
    const onPop = () => {
      const m = location.pathname.slice(base.length).match(/^\/p\/([^/]+)/);
      setPid(m ? decodeURIComponent(m[1]) : null);
      setView(fromHash(location.hash));
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [initialProductId, base]);
  useEffect(() => { document.body.style.overflow = pid ? "hidden" : ""; }, [pid]);
  // Llegó por el link de un vendedor (?v=ID): se guarda la referencia para atribuirle la venta
  useEffect(() => { capturarRefVendedor(); }, []);

  const toast = useCallback((msg: string) => {
    const k = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-2), { k, msg }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.k !== k)), 2400);
  }, []);

  const go = useCallback<Ctx["go"]>((v, opts) => {
    if (opts?.brand !== undefined || opts?.promo || opts?.cat !== undefined) setFState((s) => ({ ...s, brand: opts.brand ?? s.brand, promo: opts.promo ?? s.promo, cat: opts.cat ?? s.cat }));
    setPid(null);
    setView(v);
    history.pushState(null, "", raiz + HASH[v]);
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [raiz]);

  const openProduct = useCallback((id: string) => {
    setQuick(null);
    setPid(id);
    history.pushState({ p: id }, "", `${base}/p/${encodeURIComponent(id)}`);
  }, [base]);
  const closeProduct = useCallback(() => {
    if (history.state?.p && !history.state?.root) history.back();
    else { setPid(null); history.replaceState(null, "", raiz + HASH[view]); }
  }, [view, raiz]);

  const flyToCart = useCallback<Ctx["flyToCart"]>((from, id, talla, origen) => {
    const p = byId[id]; if (!p) return;
    const src = (from as HTMLImageElement | null)?.src || p.imagenes[0];
    const rect = (origen || from)?.getBoundingClientRect() || new DOMRect(innerWidth / 2 - 80, innerHeight / 2 - 80, 160, 160);
    const land = () => { add(id, talla); doBump(); setAdded({ id, talla, k: Date.now() }); };
    if (fly.current) fly.current.fly(src, rect, land); else land();
  }, [byId, add, doBump]);

  const productLink = useCallback((id: string) => `${typeof location === "undefined" ? "" : location.origin}${base}/p/${encodeURIComponent(id)}${vendedor ? `?v=${vendedor}` : ""}`, [base, vendedor]);

  const ctx: Ctx = { productos, byId, A, CM, view, go, openProduct, openQuick: setQuick, flyToCart, toast, productLink, catalogo, catalogos, base, uni, ciudad, preciosTienda: preciosTienda || null, master, vendedor };
  const temporada = useTemporada(A.temporada);
  const colT = coloresTemporada(temporada);
  const style = { "--ink": colT?.principal || A.colorPrincipal || "#111", "--bg": colT?.fondo || A.colorFondo || "#f3f0ea" } as CSSProperties;
  const tabs = ([["home", "Inicio", Home], ["shop", "Tienda", Grid2x2], ["sizes", "Tallas", Ruler], ["bag", "Pedido", ShoppingBag]] as [View, string, typeof Home][])
    .filter(([v]) => tenis || v !== "sizes"); // la guía de tallas en cm es solo para tenis

  return (
    <CatalogCtx.Provider value={ctx}>
      <div style={style} className="min-h-dvh bg-bg text-ink">
        <CintaTemporada v={temporada} />
        <header className="sticky top-0 z-20 border-b border-line bg-bg/90 backdrop-blur-md">
          <div className="mx-auto flex max-w-[1180px] items-center justify-between px-3 py-2.5 md:grid md:grid-cols-[1fr_auto_1fr] md:gap-6 md:px-4">
          <motion.button whileTap={{ scale: 0.85 }} onClick={() => go("home")} aria-label="Inicio" className="grid size-10 place-items-center rounded-full hover:bg-soft md:hidden"><Home size={21} /></motion.button>
          <button onClick={() => go("home")} className="font-display text-[17px] font-extrabold tracking-[.32em] pl-[.32em] md:justify-self-start md:pl-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {A.logo ? <img src={A.logo} alt={A.nombre} style={{ height: A.logoTam || 48 }} className="max-w-[58vw] object-contain md:max-w-[260px]" /> : A.nombre}
          </button>
          {/* Menú en la barra de arriba (solo PC / tablet) */}
          <nav className="hidden items-center gap-1 md:flex" aria-label="Menú principal">
            {tabs.map(([v, label, I]) => (
              <button key={v} onClick={() => go(v)}
                className={`relative flex items-center gap-2 rounded-full px-4 py-2 text-[13px] font-semibold uppercase tracking-wider transition-colors ${view === v ? "text-ink" : "text-muted hover:text-ink"}`}>
                {view === v && <motion.span layoutId="tab-pc" className="absolute inset-0 rounded-full bg-soft" transition={{ type: "spring", damping: 30, stiffness: 380 }} />}
                <I size={17} className="relative" /><span className="relative">{label}</span>
              </button>
            ))}
          </nav>
          <div className="flex md:justify-self-end">
            <motion.button whileTap={{ scale: 0.85 }} aria-label="Buscar" className="grid size-10 place-items-center rounded-full hover:bg-soft"
              onClick={() => { go("shop"); setTimeout(() => document.getElementById("buscar")?.focus(), 80); }}><Search size={21} /></motion.button>
            <BagButton />
          </div>
          </div>
          <DecoHeader v={temporada} />
        </header>
        <SelectorCatalogos />

        <main className="mx-auto max-w-[1180px] px-4 pb-[calc(110px+env(safe-area-inset-bottom))] md:pb-6">
          <AnimatePresence mode="wait">
            <motion.div key={view} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}>
              {view === "home" && (tenis ? <HomeView /> : <HomeModa />)}
              {view === "shop" && <ShopView f={f} setF={(p) => setFState((s) => ({ ...s, ...p }))} />}
              {view === "sizes" && tenis && <SizesView />}
              {view === "bag" && <BagView />}
            </motion.div>
          </AnimatePresence>
          {/* en el celular no hay pie de página: el acceso de vendedores va al final del inicio */}
          {view === "home" && (
            <p className="mt-10 text-center md:hidden">
              <a href="/admin/login" rel="nofollow" className="text-[12.5px] text-muted underline underline-offset-4">Soy vendedor</a>
            </p>
          )}
        </main>
        <FooterWeb />

        <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 flex justify-around border-t border-line bg-card pt-1.5 md:hidden">
          {tabs.map(([v, label, I]) => (
            <button key={v} onClick={() => go(v)} className={`relative flex flex-col items-center gap-0.5 px-4 pb-1.5 pt-1 text-[10.5px] uppercase tracking-wider ${view === v ? "font-bold text-ink" : "text-muted"}`}>
              {view === v && <motion.span layoutId="tab" className="absolute -top-1.5 h-[3px] w-8 rounded-full bg-ink" />}
              <motion.span animate={{ y: view === v ? -1 : 0, scale: view === v ? 1.1 : 1 }}><I size={21} /></motion.span>{label}
            </button>
          ))}
        </nav>

        <EfectosTemporada v={temporada} />
        <BagBar hidden={view === "bag" || !!added} />
        <Mascota key={pid || view} vista={pid ? `p:${pid}` : view} oculto={(view === "bag" && !pid) || !!quick || !!added} producto={pid ? byId[pid] : undefined} />
        <Ruleta oculto={!!pid || !!quick || !!added || view === "bag"} />
        <ProductSheet p={pid ? byId[pid] : null} onClose={closeProduct} />
        <QuickAdd p={quick ? byId[quick] : null} onClose={() => setQuick(null)} />
        <AddedDrawer item={added} onClose={() => setAdded(null)} />
        <Toasts items={toasts} />
        <AvisoMensajes tienda={A.nombre} />
        <FlyLayer ref={fly} />
      </div>
    </CatalogCtx.Provider>
  );
}
