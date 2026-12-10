"use client";
import { AnimatePresence, motion, useAnimationControls } from "motion/react";
import { marcarCompraDirecta } from "./compraDirecta";
import { ponerActividad } from "./actividad";
import { EnvioGratisNota } from "./EnvioGratis";
import { ILIMITADO, pocas, txtStockTalla, type ModoStock } from "@/lib/stockVisible";
import { PrecioTiendaAdmin } from "./ProductCard";
import { Check, ChevronLeft, ImageIcon, Share2, ShoppingBag, ZoomIn } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useCart } from "@/lib/cart";
import { cap, cmTxt, inStock, money, waUrl } from "@/lib/format";
import type { Producto } from "@/lib/types";
import { WhatsAppIcon } from "../ui/WhatsAppIcon";
import { BagButton } from "./BagButton";
import { useCatalog } from "./context";
import { PromoModal, ShareModal } from "./ShareModals";
import { ZoomViewer } from "./ZoomViewer";
import { BotonMeGusta } from "./MeGusta";
import { Relacionados } from "./Relacionados";

export function ProductSheet({ p, onClose }: { p: Producto | null; onClose: () => void }) {
  return (
    <AnimatePresence>
      {p && (
        <motion.div key="sheet" className="fixed inset-0 z-50 flex flex-col bg-bg"
          initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
          transition={{ type: "spring", damping: 32, stiffness: 300 }}>
          <Inner key={p.id} p={p} onClose={onClose} />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Inner({ p, onClose }: { p: Producto; onClose: () => void }) {
  const { A, CM, flyToCart, toast, catalogo, preciosTienda, master, vendedor, go } = useCatalog();
  // "Imagen para redes": el dueño y los vendedores conectados (el vendedor la comparte con su link)
  const afiche = master || !!vendedor;
  const miTalla = useCart((s) => s.miTalla);
  const [size, setSize] = useState<string | null>(() => p.tallas.find((t) => t.talla === miTalla && t.stock > 0)?.talla ?? null);
  const [slide, setSlide] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [added, setAdded] = useState(false);
  const [share, setShare] = useState(false);
  const [promo, setPromo] = useState(false);
  const gal = useRef<HTMLDivElement>(null);
  const shake = useAnimationControls();
  const t = p.tallas.find((x) => x.talla === size);
  const price = t ? t.precio : p.precio, before = t ? t.precioAntes : p.precioAntes;
  const off = before ? Math.round((1 - price / before) * 100) : 0;
  const avail = inStock(p);

  useEffect(() => { if (!added) return; const id = setTimeout(() => setAdded(false), 1800); return () => clearTimeout(id); }, [added]);

  const needSize = () => {
    if (size) return false;
    toast(`Elige tu talla primero ${catalogo.tipo === "tenis" ? "👟" : catalogo.icono}`);
    shake.start({ x: [0, -10, 10, -8, 8, -4, 0], transition: { duration: 0.45 } });
    return true;
  };
  const add = (e: React.MouseEvent<HTMLElement>) => {
    if (needSize()) return;
    const img = gal.current?.querySelectorAll("img")[slide] as HTMLElement | undefined;
    // la foto sale desde el botón que tocó el cliente
    flyToCart(img || null, p.id, size!, e.currentTarget);
    setAdded(true);
  };
  // Comprar ahora: lo mete a la bolsa (sin duplicarlo) y lleva al cliente a llenar sus datos antes de ir a WhatsApp
  // "En vivo" del panel: qué hace el cliente en la ficha
  useEffect(() => { ponerActividad(size ? `👟 Eligió talla ${size}` : "👀 Mirando el producto, sin talla aún"); }, [size]);

  const buy = () => {
    if (needSize()) return;
    const c = useCart.getState();
    if (!c.items.some((x) => x.id === p.id && x.talla === size)) { c.add(p.id, size!); c.doBump(); }
    marcarCompraDirecta();
    go("bag");
  };

  return (
    <>
      <div className="flex items-center justify-between border-b border-line px-2.5 py-2 text-xs font-bold uppercase tracking-[.14em]">
        <motion.button whileTap={{ scale: 0.85 }} onClick={onClose} aria-label="Volver" className="grid size-10 place-items-center rounded-full hover:bg-soft"><ChevronLeft /></motion.button>
        <span>{p.marca}</span>
        <div className="flex">
          <motion.button whileTap={{ scale: 0.85 }} onClick={() => setShare(true)} aria-label="Compartir" className="grid size-10 place-items-center rounded-full hover:bg-soft"><Share2 size={20} /></motion.button>
          <BagButton />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto pb-10">
        <div className="mx-auto grid w-full max-w-6xl md:grid-cols-[1.1fr_1fr] md:gap-8 md:p-6">
          {/* Galería */}
          <div className="relative md:sticky md:top-6 md:self-start">
            <button onClick={() => setZoom(true)} aria-label="Ampliar foto"
              className="absolute right-3 top-3 z-10 flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-xs font-bold text-neutral-900 shadow-md backdrop-blur transition hover:scale-105">
              <ZoomIn size={15} />Zoom
            </button>
            {p.uno1 && <span className="absolute left-3 top-3 z-10 rounded-lg bg-ink px-2.5 py-1 text-sm font-black tracking-wide text-white shadow-md">1.1</span>}
            <div ref={gal} onScroll={(e) => setSlide(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
              className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto bg-card md:rounded-3xl">
              {p.imagenes.map((src, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <motion.img key={src} src={src} alt={`${p.nombre} foto ${i + 1}`} loading={i ? "lazy" : "eager"} onClick={() => setZoom(true)}
                  initial={i === 0 ? { scale: 1.08, opacity: 0 } : false} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.5 }}
                  className="aspect-square w-full flex-none cursor-zoom-in snap-center object-cover" />
              ))}
            </div>
            {p.imagenes.length > 1 && (
              <div className="flex justify-center gap-1.5 pt-3">
                {p.imagenes.map((_, i) => (
                  <motion.button key={i} aria-label={`Foto ${i + 1}`} animate={{ width: i === slide ? 18 : 6, backgroundColor: i === slide ? "var(--ink)" : "#cfc9bd" }}
                    onClick={() => gal.current?.scrollTo({ left: i * gal.current.clientWidth, behavior: "smooth" })}
                    className="h-1.5 rounded-full" />
                ))}
              </div>
            )}
            {p.imagenes.length > 1 && (
              <div className="no-scrollbar mt-3 hidden gap-2 overflow-x-auto md:flex">
                {p.imagenes.map((src, i) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={src} src={src} alt="" onClick={() => gal.current?.scrollTo({ left: i * gal.current.clientWidth, behavior: "smooth" })}
                    className={`size-16 cursor-pointer rounded-xl object-cover transition ${i === slide ? "ring-2 ring-ink" : "opacity-60 hover:opacity-100"}`} />
                ))}
              </div>
            )}
          </div>

          {/* Info */}
          <motion.div className="px-[18px] pt-2 md:px-0" initial="h" animate="s"
            variants={{ s: { transition: { staggerChildren: 0.05, delayChildren: 0.1 } } }}>
            {[
              <p key="b" className="mb-1 mt-2.5 flex items-center gap-2 text-[11.5px] font-bold uppercase tracking-[.14em] text-muted">
                {p.uno1 && <span className="rounded-md bg-ink px-2 py-0.5 text-[12px] font-black tracking-wide text-white">1.1</span>}
                {[p.marca, cap(p.modelo)].filter(Boolean).join(" · ")}
              </p>,
              <h1 key="n" className="mb-2 font-display text-[26px] font-extrabold uppercase leading-tight md:text-4xl">{p.nombre}</h1>,
              <div key="p" className="flex items-center gap-2.5 text-[22px] font-extrabold">
                <AnimatePresence mode="popLayout">
                  <motion.span key={price} initial={{ y: -12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 12, opacity: 0 }}
                    className={before ? "text-sale" : ""}>{money(price)}</motion.span>
                </AnimatePresence>
                {before && <><s className="text-[15px] font-medium text-muted">{money(before)}</s>
                  <span className="rounded-md bg-sale px-2 py-1 text-xs text-white">-{off}%</span></>}
              </div>,
              ...(preciosTienda?.[p.id] ? [<div key="adm" className="mt-1.5"><PrecioTiendaAdmin grande tuyo={price}
                tienda={(size && preciosTienda[p.id].tallas[size]) || preciosTienda[p.id].tienda} antes={size ? null : preciosTienda[p.id].antes} /></div>] : []),
              <StockPill key="s" p={p} t={t} modo={A.mostrarStock} />,
              <EnvioGratisNota key="env" gratis={p.domicilioGratis} />,
            ].map((el, i) => <motion.div key={i} variants={{ h: { opacity: 0, y: 12 }, s: { opacity: 1, y: 0 } }}>{el}</motion.div>)}

            <div className="mb-2.5 mt-5 flex items-baseline justify-between text-xs font-bold uppercase tracking-widest">
              <span>Elige tu talla</span>
            </div>
            <motion.div animate={shake} className="grid grid-cols-5 gap-2">
              {p.tallas.map((s, i) => {
                const ok = s.stock > 0, on = s.talla === size;
                return (
                  <motion.button key={s.talla} disabled={!ok} onClick={() => setSize(s.talla)}
                    initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: ok ? 1 : 0.4, scale: 1 }} transition={{ delay: 0.15 + i * 0.025 }}
                    whileTap={ok ? { scale: 0.9 } : undefined}
                    aria-label={`Talla ${s.talla}${ok ? "" : " agotada"}`}
                    className={`relative flex flex-col items-center gap-px overflow-hidden rounded-xl border-[1.5px] py-2 pb-1.5 ${!ok ? "striped border-line" : on ? "border-ink text-white" : s.talla === miTalla ? "border-ink bg-card" : "border-line bg-card"}`}>
                    {on && <motion.span layoutId="size-pill" className="absolute inset-0 bg-ink" transition={{ type: "spring", damping: 25, stiffness: 400 }} />}
                    <b className={`relative text-base ${ok ? "" : "font-medium line-through"}`}>{s.talla}</b>
                    <small className={`relative text-[10.5px] ${on ? "text-white/80" : "text-muted"}`}>{cmTxt(CM[s.talla])}</small>
                    {ok && txtStockTalla(s.stock, A.mostrarStock) && <span className={`relative text-[10px] font-bold ${pocas(s.stock) ? (on ? "text-amber-300" : "text-warn") : on ? "text-white/80" : "text-[#2a7a2a]"}`}>{txtStockTalla(s.stock, A.mostrarStock)}</span>}
                  </motion.button>
                );
              })}
            </motion.div>
            {catalogo.tipo === "tenis" && <p className="mt-2.5 text-xs text-muted">
              {miTalla ? <>Tu talla guardada: <b>{miTalla}</b> ({cmTxt(CM[miTalla])}). </> : null}Debajo de cada talla ves el largo de plantilla.
            </p>}

            <div className="my-5 grid gap-2.5">
              <motion.button whileTap={{ scale: 0.97 }} disabled={!avail.length} onClick={buy}
                className="flex h-[52px] items-center justify-center gap-2 rounded-xl bg-wa font-semibold text-white shadow-[0_8px_22px_rgba(31,168,85,.3)] disabled:opacity-40">
                <WhatsAppIcon /> Comprar ahora
              </motion.button>
              <motion.button whileTap={{ scale: 0.97 }} disabled={!avail.length} onClick={add}
                animate={{ backgroundColor: added ? "#1fa855" : "var(--ink)" }}
                className="relative flex h-[52px] items-center justify-center gap-2 overflow-hidden rounded-xl font-semibold text-white disabled:opacity-40">
                <AnimatePresence mode="wait" initial={false}>
                  {added ? (
                    <motion.span key="ok" className="flex items-center gap-2" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -20, opacity: 0 }}>
                      <motion.span initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 500 }}><Check size={20} strokeWidth={3} /></motion.span>
                      ¡Agregado a tu pedido!
                    </motion.span>
                  ) : (
                    <motion.span key="add" className="flex items-center gap-2" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -20, opacity: 0 }}>
                      <ShoppingBag size={20} /> Agregar a la bolsa
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>
              <div className="grid grid-cols-2 gap-2.5">
                <motion.button whileTap={{ scale: 0.97 }} onClick={() => setShare(true)} className="flex h-[50px] items-center justify-center gap-2 rounded-xl border-[1.5px] border-ink font-semibold"><Share2 size={19} />Compartir</motion.button>
                {master
                  ? <motion.button whileTap={{ scale: 0.97 }} onClick={() => setPromo(true)} title="Solo tú lo ves" className="flex h-[50px] items-center justify-center gap-2 rounded-xl border-[1.5px] border-dashed border-amber-500 bg-amber-50 font-semibold text-amber-900"><ImageIcon size={19} />Crear imagen</motion.button>
                  : <BotonMeGusta id={p.id} onCambio={(on) => toast(on ? "❤️ Guardado en tus favoritos" : "Quitado de tus favoritos")} />}
              </div>
            </div>
            {p.descripcion && <p className="whitespace-pre-line text-sm leading-relaxed text-[#444]">{p.descripcion}</p>}
          </motion.div>
        </div>
        <Relacionados p={p} />
      </div>
      <ShareModal open={share} onClose={() => setShare(false)} p={p} onImage={afiche ? () => { setShare(false); setPromo(true); } : undefined} />
      {afiche && <PromoModal open={promo} onClose={() => setPromo(false)} p={p} />}
      <AnimatePresence>
        {zoom && <ZoomViewer fotos={p.imagenes} inicio={slide} alt={p.nombre} onClose={(i) => {
          setZoom(false);
          gal.current?.scrollTo({ left: i * gal.current.clientWidth, behavior: "instant" as ScrollBehavior });
        }} />}
      </AnimatePresence>
    </>
  );
}

function StockPill({ p, t, modo = "siempre" }: { p: Producto; t?: Producto["tallas"][number]; modo?: ModoStock }) {
  const avail = inStock(p);
  const contable = avail.filter((x) => x.stock < ILIMITADO);
  const total = contable.reduce((s, x) => s + x.stock, 0);
  const verTotal = modo === "siempre" && contable.length === avail.length && total > 0;
  let cls = "bg-[#e6f4e6] text-[#2a7a2a]", txt = `${avail.length} talla${avail.length > 1 ? "s" : ""} disponible${avail.length > 1 ? "s" : ""}${verTotal ? ` · ${total} ${total === 1 ? "unidad" : "unidades"} en stock` : ""}`;
  if (!avail.length) { cls = "bg-[#eee] text-[#777]"; txt = "Agotado"; }
  else if (t) {
    const n = txtStockTalla(t.stock, modo);
    if (pocas(t.stock)) { cls = "bg-[#fff1dc] text-warn"; txt = t.stock === 1 ? `¡Queda solo 1 en talla ${t.talla}!` : `¡Quedan solo ${t.stock} en talla ${t.talla}!`; }
    else txt = n ? `${n} en talla ${t.talla}` : `Disponible en talla ${t.talla}`;
  }
  return (
    <AnimatePresence mode="wait">
      <motion.p key={txt} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 8 }}
        className={`mt-2.5 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[12.5px] font-semibold ${cls}`}>
        <span className="relative flex size-2"><span className="absolute inline-flex size-full animate-ping rounded-full bg-current opacity-50" /><span className="relative size-2 rounded-full bg-current" /></span>
        {txt}
      </motion.p>
    </AnimatePresence>
  );
}
