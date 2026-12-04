"use client";
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from "motion/react";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useCart } from "@/lib/cart";
import { cmTxt, money, waUrl } from "@/lib/format";
import { drawRecibo } from "@/lib/receiptCanvas";
import { OrderSuccess, type OrderState } from "./OrderSuccess";
import { ConfirmDialog } from "../ui/Modal";
import { WhatsAppIcon } from "../ui/WhatsAppIcon";
import { useCatalog } from "./context";
import { ProductCard } from "./ProductCard";

/** Número que "corre" hasta el valor nuevo */
export function Ticker({ value, className }: { value: number; className?: string }) {
  const mv = useMotionValue(value);
  const txt = useTransform(mv, (v) => money(v));
  useEffect(() => { const c = animate(mv, value, { duration: 0.6, ease: "easeOut" }); return () => c.stop(); }, [value, mv]);
  return <motion.span className={className}>{txt}</motion.span>;
}

export function useBagLines() {
  const { byId } = useCatalog();
  const items = useCart((s) => s.items);
  return useMemo(() => items.map((b, i) => {
    const p = byId[b.id]; if (!p) return null;
    const t = p.tallas.find((x) => x.talla === b.talla);
    return { ...b, i, p, precio: t ? t.precio : p.precio, antes: t?.precioAntes ?? null, ok: !!(t && t.stock > 0), stock: t?.stock ?? 0 };
  }).filter((x): x is NonNullable<typeof x> => !!x), [items, byId]);
}

export function BagView() {
  const { A, CM, productos, go, openProduct, toast } = useCatalog();
  const lines = useBagLines();
  const { setQty, clear, cliente, setCliente, miTalla } = useCart();
  const [confirm, setConfirm] = useState(false);
  const [openData, setOpenData] = useState(false);
  const n = lines.reduce((a, l) => a + l.qty, 0);
  const total = lines.reduce((a, l) => a + l.precio * l.qty, 0);
  const before = lines.reduce((a, l) => a + (l.antes || l.precio) * l.qty, 0);

  const upsell = useMemo(() => {
    const inBag = new Set(lines.map((l) => l.p.id));
    const size = lines[0]?.talla || miTalla;
    const brands = new Set(lines.map((l) => l.p.marca));
    return productos.filter((p) => p.disponible && !inBag.has(p.id) && (!size || p.tallas.some((t) => t.talla === size && t.stock > 0)))
      .sort((a, b) => Number(brands.has(b.marca)) - Number(brands.has(a.marca)) || (b.precioAntes ? 1 : 0) - (a.precioAntes ? 1 : 0))
      .slice(0, 10);
  }, [lines, productos, miTalla]);
  const upsellSize = lines[0]?.talla || miTalla;

  const [orderSt, setOrderSt] = useState<OrderState>(null);
  const order = async () => {
    if (!lines.some((l) => l.ok)) return toast("No hay productos disponibles en tu pedido");
    setOrderSt({ fase: "creando" });
    try {
      // 1) El servidor crea el pedido y recalcula precios/stock
      const r = await fetch("/api/pedidos", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: lines.filter((l) => l.ok).map((l) => ({ id: l.p.id, talla: l.talla, qty: l.qty })), cliente }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "No se pudo crear el pedido");
      const ped = j.pedido;
      // 2) Comprobante con fotos (imagen JPG)
      const cv = document.createElement("canvas");
      await drawRecibo(cv, ped, A, CM);
      const blob: Blob | null = await new Promise((res) => cv.toBlob(res, "image/jpeg", 0.9));
      let img: string | null = null;
      if (blob) {
        img = URL.createObjectURL(blob);
        await fetch(`/api/pedidos/${ped.id}/imagen`, { method: "PUT", headers: { "x-token": j.token, "Content-Type": "image/jpeg" }, body: blob }).catch(() => {});
      }
      // 3) Mensaje corto y limpio; el link muestra el comprobante como vista previa
      const url = `${location.origin}/pedido/${ped.id}`;
      const lista = ped.items.map((it: { nombre: string; talla: string; qty: number }) => `• ${it.nombre} — Talla ${it.talla}${it.qty > 1 ? ` x${it.qty}` : ""}`).join("\n");
      const msg = `¡Hola! 👋 Quiero hacer este pedido:

🧾 *Pedido #${ped.id}*
${lista}

👟 ${ped.pares} par${ped.pares > 1 ? "es" : ""} · *Total ${money(ped.total)}*

Comprobante: ${url}

¿Me confirmas disponibilidad y forma de pago? 🙌`;
      setOrderSt({ fase: "listo", id: ped.id, total: ped.total, pares: ped.pares, img, url, waLink: waUrl(A.whatsapp, msg) });
    } catch (e) {
      setOrderSt(null);
      toast((e as Error).message);
    }
  };
  const sendOrder = () => {
    if (orderSt?.fase !== "listo") return;
    window.open(orderSt.waLink, "_blank");
    clear();
    setTimeout(() => { setOrderSt(null); toast("¡Gracias! Te responderemos por WhatsApp 🙌"); }, 400);
  };

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex items-baseline justify-between">
        <h2 className="mb-3.5 mt-5 font-display text-[21px] font-extrabold uppercase tracking-wide">Tu pedido</h2>
        {n > 0 && <span className="font-semibold text-muted">{n} par{n > 1 ? "es" : ""}</span>}
      </div>

      {!lines.length ? (
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="px-5 py-14 text-center text-muted">
          <motion.div animate={{ y: [0, -8, 0] }} transition={{ repeat: Infinity, duration: 2.2, ease: "easeInOut" }} className="mx-auto mb-3 w-fit"><ShoppingBag size={52} strokeWidth={1.4} /></motion.div>
          <p>Tu pedido está vacío.<br />Toca <b className="text-ink">+</b> en cualquier tenis para agregarlo.</p>
          <button onClick={() => go("shop")} className="mx-auto mt-4 block h-[50px] w-full max-w-[260px] rounded-xl bg-ink font-semibold text-white">Ver catálogo</button>
        </motion.div>
      ) : (
        <>
          <motion.ul layout className="grid gap-2.5">
            <AnimatePresence initial={false}>
              {lines.map((l) => (
                <motion.li key={l.p.id + l.talla} layout
                  initial={{ opacity: 0, x: -30, scale: 0.95 }} animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, x: 120, height: 0, marginBottom: -10, transition: { duration: 0.3 } }}
                  drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={{ left: 0, right: 0.6 }}
                  onDragEnd={(_, info) => { if (info.offset.x > 110) setQty(l.i, 0); }}
                  className="flex items-center gap-3 rounded-2xl border border-line bg-card p-2.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={l.p.imagenes[0]} alt="" onClick={() => openProduct(l.p.id)} className="size-[74px] cursor-pointer rounded-xl bg-soft object-cover" />
                  <div className="min-w-0 flex-1">
                    <span className="text-[10px] font-semibold uppercase tracking-widest text-muted">{l.p.marca}</span>
                    <strong className="block truncate text-[13.5px] uppercase">{l.p.nombre}</strong>
                    <span className="text-[12.5px] text-muted">Talla <b className="text-ink">{l.talla}</b>{CM[l.talla] ? ` · ${cmTxt(CM[l.talla])}` : ""}{!l.ok && <b className="text-sale"> · agotada</b>}</span>
                    <div className="mt-1.5 flex items-center gap-2">
                      <motion.button whileTap={{ scale: 0.8 }} onClick={() => setQty(l.i, l.qty - 1)} aria-label="Quitar uno" className="grid size-7 place-items-center rounded-full border border-line">
                        {l.qty > 1 ? <Minus size={14} /> : <Trash2 size={13} className="text-sale" />}
                      </motion.button>
                      <AnimatePresence mode="popLayout"><motion.b key={l.qty} initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 10, opacity: 0 }} className="w-4 text-center">{l.qty}</motion.b></AnimatePresence>
                      <motion.button whileTap={{ scale: 0.8 }} disabled={l.qty >= l.stock} onClick={() => setQty(l.i, l.qty + 1)} aria-label="Agregar uno" className="grid size-7 place-items-center rounded-full border border-line disabled:opacity-30"><Plus size={14} /></motion.button>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-0.5 whitespace-nowrap text-sm">
                    <Ticker value={l.precio * l.qty} className="font-bold" />
                    {l.antes && <s className="text-[11.5px] text-muted">{money(l.antes * l.qty)}</s>}
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </motion.ul>
          <p className="mt-2 text-center text-[11.5px] text-muted">Desliza un producto a la derecha para quitarlo</p>

          <motion.div layout className="mt-3 grid gap-2.5 rounded-2xl border border-line bg-card p-4">
            <div className="flex justify-between text-[13px] text-muted">
              <span>{n} par{n > 1 ? "es" : ""}</span>
              <AnimatePresence>{before > total && <motion.span initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }}>Ahorras <b className="text-sale"><Ticker value={before - total} /></b></motion.span>}</AnimatePresence>
            </div>
            <div className="flex items-center justify-between text-[17px]"><span>Total</span><Ticker value={total} className="text-2xl font-extrabold" /></div>

            <div className="rounded-xl bg-bg">
              <button onClick={() => setOpenData(!openData)} className="flex w-full items-center justify-between p-3.5 text-left text-sm font-semibold">
                <span>📦 Tus datos para el envío <small className="font-normal text-muted">(opcional)</small></span>
                <motion.span animate={{ rotate: openData ? 180 : 0 }}>⌄</motion.span>
              </button>
              <AnimatePresence initial={false}>
                {openData && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                    <div className="grid gap-2 px-3.5 pb-3.5">
                      {([["nombre", "Nombre", "name"], ["ciudad", "Ciudad", "address-level2"], ["direccion", "Dirección / barrio", "street-address"], ["nota", "Nota (ej: para regalo)", "off"]] as const).map(([k, ph, ac]) => (
                        <input key={k} value={cliente[k]} onChange={(e) => setCliente({ [k]: e.target.value })} placeholder={ph} autoComplete={ac}
                          className="h-11 rounded-xl border border-line bg-card px-3 outline-none focus:border-ink" />
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <motion.button onClick={order} whileTap={{ scale: 0.97 }} whileHover={{ scale: 1.01 }}
              className="relative flex h-[58px] items-center justify-center gap-2 overflow-hidden rounded-xl bg-wa text-[15.5px] font-semibold text-white shadow-[0_8px_22px_rgba(31,168,85,.35)]">
              <motion.span className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent"
                animate={{ x: ["-150%", "350%"] }} transition={{ repeat: Infinity, duration: 2.4, ease: "easeInOut", repeatDelay: 1 }} />
              <WhatsAppIcon /> Solicitar pedido por WhatsApp
            </motion.button>
            <button onClick={() => setConfirm(true)} className="justify-self-center text-sm text-muted underline underline-offset-4">Vaciar pedido</button>
          </motion.div>
        </>
      )}

      {upsell.length > 0 && (
        <>
          <div className="mb-3 mt-8 flex items-baseline justify-between">
            <h2 className="font-display text-[21px] font-extrabold uppercase tracking-wide">{lines.length ? "Completa tu pedido" : "Te pueden gustar"}</h2>
            {upsellSize && <span className="text-[12.5px] text-muted">en talla {upsellSize}</span>}
          </div>
          <div className="no-scrollbar -mx-4 grid snap-x auto-cols-[46%] grid-flow-col gap-3 overflow-x-auto px-4 pb-2 md:auto-cols-[30%]">
            {upsell.map((p, i) => <div key={p.id} className="snap-start"><ProductCard p={p} i={i} /></div>)}
          </div>
        </>
      )}

      <OrderSuccess state={orderSt} onSend={sendOrder} onClose={() => setOrderSt(null)} />
      <ConfirmDialog open={confirm} danger title="¿Vaciar el pedido?" text={`Se quitarán los ${n} pares de tu pedido.`} confirmLabel="Sí, vaciar"
        onCancel={() => setConfirm(false)} onConfirm={() => { clear(); setConfirm(false); toast("Pedido vaciado"); }} />
    </div>
  );
}
