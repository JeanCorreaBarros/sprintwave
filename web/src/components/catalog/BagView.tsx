"use client";
import { leerRefLocal } from "@/lib/refCliente";
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from "motion/react";
import { EnvioGratis } from "./EnvioGratis";
import { tomarCompraDirecta } from "./compraDirecta";
import { ponerActividad } from "./actividad";
import { AvisoPoliticas } from "./LinkPoliticas";
import { AlertCircle, Check, Loader2, LocateFixed, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { CAMPOS, REQUERIDOS, celularVisible, validarCliente, type CampoCliente } from "@/lib/cliente";
import { useCart } from "@/lib/cart";
import { cmTxt, money, waUrl } from "@/lib/format";
import { drawRecibo } from "@/lib/receiptCanvas";
import { OrderSuccess, type OrderState } from "./OrderSuccess";
import { DURACION_CAJA } from "./CajaPedido";
import { ConfirmDialog } from "../ui/Modal";
import { WhatsAppIcon } from "../ui/WhatsAppIcon";
import { useCatalog } from "./context";
import { activarNotificaciones, guardarMiPedido, pushPermiso } from "@/lib/misPedidos";
import { ProductCard } from "./ProductCard";
import { AlertaTalla } from "./AlertaTalla";
import { CiudadPicker } from "./CiudadPicker";
import { ubicarme } from "@/lib/ubicacion";
import { useRuleta } from "@/lib/ruletaCliente";
import { descuentoPremio } from "@/lib/ruleta";
import { detallePremio } from "./Ruleta";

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
  const { A, CM, productos, go, openProduct, toast, catalogo, uni } = useCatalog();
  const lines = useBagLines();
  const { setQty, clear, cliente, setCliente, miTalla } = useCart();
  const [confirm, setConfirm] = useState(false);
  const [verErrores, setVerErrores] = useState(false);
  const [tocados, setTocados] = useState<Partial<Record<CampoCliente, boolean>>>({});
  const form = useRef<HTMLDivElement>(null);
  const errores = validarCliente(cliente);
  const faltan = Object.keys(errores).length;
  const n = lines.reduce((a, l) => a + l.qty, 0);
  const total = lines.reduce((a, l) => a + l.precio * l.qty, 0);
  const before = lines.reduce((a, l) => a + (l.antes || l.precio) * l.qty, 0);
  // Premio de la ruleta: aquí solo se muestra; el servidor lo valida y calcula el descuento real al crear el pedido
  const premio = useRuleta((s) => s.premio);
  const ruletaOn = !!A.ruletaPublica?.activa;
  const abrirRuleta = useRuleta((s) => s.abrir);
  const puedeGirar = useRuleta((s) => s.listo && s.proximo === 0);
  const subtotalOk = lines.filter((l) => l.ok).reduce((a, l) => a + l.precio * l.qty, 0);
  const faltaMinimo = premio?.compraMinima ? Math.max(0, premio.compraMinima - subtotalOk) : 0;
  const premioAplica = !!premio && !faltaMinimo && subtotalOk > 0;
  // el premio vale por un solo par: el que el cliente elige (si no elige, el más barato)
  const parElegido = useRuleta((s) => s.par);
  const setPar = useRuleta((s) => s.setPar);
  const okLines = lines.filter((l) => l.ok);
  const lineaElegida = okLines.find((l) => `${l.p.id}|${l.talla}` === parElegido);
  const baratoKey = okLines.length ? (() => { const m = okLines.reduce((a, l) => (l.precio < a.precio ? l : a)); return `${m.p.id}|${m.talla}`; })() : "";
  const parKey = lineaElegida ? parElegido! : baratoKey;
  const parPremio = okLines.find((l) => `${l.p.id}|${l.talla}` === parKey);
  const descuento = premioAplica && premio ? descuentoPremio(premio, parPremio ? parPremio.precio : 0) : 0;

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
  // Llegó desde "Comprar ahora": lleva a los datos y resalta el botón de WhatsApp
  const [resaltar, setResaltar] = useState(false);
  useEffect(() => {
    if (!tomarCompraDirecta()) return;
    setResaltar(true);
    const t = setTimeout(() => {
      form.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      const primero = CAMPOS.find((c) => validarCliente(useCart.getState().cliente)[c.k])?.k;
      if (primero) setTimeout(() => (form.current?.querySelector(`[name="${primero}"]`) as HTMLInputElement | null)?.focus({ preventScroll: true }), 450);
    }, 350);
    return () => clearTimeout(t);
  }, []);
  const [alertaTalla, setAlertaTalla] = useState(false);
  // dirección por GPS (se puede corregir después a mano)
  const [ubicandoDir, setUbicandoDir] = useState(false);
  const [avisoDir, setAvisoDir] = useState("");
  const dirPorGps = async () => {
    setUbicandoDir(true); setAvisoDir("");
    try {
      const u = await ubicarme();
      const c = useCart.getState().cliente;
      setCliente({ ...(u.direccion ? { direccion: u.direccion } : {}), ...(u.ciudad && !c.ciudad ? { ciudad: u.ciudad } : {}) });
      setAvisoDir(u.direccion ? "📍 Revisa la dirección y agrega lo que falte (apto, casa, referencia)." : "No encontramos la calle exacta: escríbela a mano.");
    } catch (e) { setAvisoDir((e as Error).message); }
    finally { setUbicandoDir(false); }
  };
  // "En vivo" del panel: en qué paso del pedido va el cliente
  const [escribiendo, setEscribiendo] = useState(false);
  const enviado = useRef(false);
  useEffect(() => {
    if (!lines.length) { if (!enviado.current) ponerActividad(null); return; }
    enviado.current = false;
    ponerActividad(
      orderSt?.fase === "creando" ? "⏳ Generando su pedido…"
      : orderSt?.fase === "listo" ? "📲 Pedido creado, a punto de enviarlo por WhatsApp"
      : alertaTalla ? "📏 Confirmando su talla antes de pedir"
      : !faltan ? "✅ Datos completos, falta tocar WhatsApp"
      : escribiendo || faltan < REQUERIDOS ? `✍️ Llenando sus datos (${REQUERIDOS - faltan}/${REQUERIDOS})`
      : `🛍️ Revisando su bolsa (${uni(n)})`);
  }, [lines.length, n, faltan, escribiendo, orderSt?.fase, alertaTalla]); // eslint-disable-line react-hooks/exhaustive-deps
  const order = async (tallaOk = false) => {
    if (!lines.some((l) => l.ok)) return toast("No hay productos disponibles en tu pedido");
    if (faltan) {
      // Datos obligatorios: muestra qué falta, sacude el formulario y lleva al primer campo
      setVerErrores(true);
      toast(faltan === 1 ? "Te falta 1 dato para enviar tu pedido" : `Te faltan ${faltan} datos para enviar tu pedido`);
      form.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      animate(form.current!, { x: [0, -10, 10, -6, 6, 0] }, { duration: 0.45 });
      const primero = CAMPOS.find((c) => errores[c.k])?.k;
      setTimeout(() => (form.current?.querySelector(`[name="${primero}"]`) as HTMLInputElement | null)?.focus({ preventScroll: true }), 350);
      return;
    }
    // Antes de enviar: "¿Seguro de tu talla?" (solo tenis, si está encendido en el panel)
    if (!tallaOk && catalogo.tipo === "tenis" && A.guiaTalla?.alerta) { setAlertaTalla(true); return; }
    // la caja se anima mientras el servidor crea el pedido (dura al menos lo que dura la animación)
    const t0 = Date.now();
    setOrderSt({ fase: "creando", fotos: lines.filter((l) => l.ok).flatMap((l) => Array(Math.min(l.qty, 3)).fill(l.p.imagenes[0] || "")).slice(0, 3) });
    try {
      // 1) El servidor crea el pedido y recalcula precios/stock
      const r = await fetch("/api/pedidos", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ catalogo: catalogo.id, items: lines.filter((l) => l.ok).map((l) => ({ id: l.p.id, talla: l.talla, qty: l.qty })), cliente, ref: leerRefLocal(), ...(premioAplica && premio ? { premio: premio.codigo, premioPara: parKey } : {}) }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "No se pudo crear el pedido");
      const ped = j.pedido;
      // el premio ya quedó usado en este pedido (o el servidor dijo que no servía): se quita del teléfono
      if (ped.premio || j.avisoPremio) useRuleta.getState().setPremio(null);
      if (j.avisoPremio) toast(j.avisoPremio);
      guardarMiPedido(ped.id, j.clave);
      if (pushPermiso() === "granted") activarNotificaciones(ped.id, j.clave, false).catch(() => {});
      // 2) Comprobante con fotos (imagen JPG)
      const cv = document.createElement("canvas");
      await drawRecibo(cv, ped, A, CM, uni);
      const blob: Blob | null = await new Promise((res) => cv.toBlob(res, "image/jpeg", 0.9));
      let img: string | null = null;
      if (blob) {
        img = URL.createObjectURL(blob);
        await fetch(`/api/pedidos/${ped.id}/imagen`, { method: "PUT", headers: { "x-token": j.token, "Content-Type": "image/jpeg" }, body: blob }).catch(() => {});
      }
      // 3) Mensaje corto y limpio; el link muestra el comprobante como vista previa
      const url = `${location.origin}/pedido/${ped.id}`;
      const lista = ped.items.map((it: { nombre: string; talla: string; qty: number }) => `• ${it.nombre} — Talla ${it.talla}${it.qty > 1 ? ` x${it.qty}` : ""}`).join("\n");
      const cl = ped.cliente;
      const pr = ped.premio as { texto: string; tipo: string; descuento: number } | undefined;
      const gratisPorPares = !!A.envioGratisDesde && ped.pares >= A.envioGratisDesde;
      const lineaPremio = pr ? `\n🎁 *Premio de la ruleta:* ${pr.texto}${pr.descuento ? ` (-${money(pr.descuento)}${parPremio ? ` en ${parPremio.p.nombre} talla ${parPremio.talla}` : ""})` : ""}${pr.tipo === "envio" && !gratisPorPares ? "\n🚚 *Domicilio GRATIS* (premio de la ruleta)" : ""}` : "";
      const msg = `¡Hola! 👋 Soy ${cl.nombre} y quiero hacer este pedido:

🧾 *Pedido #${ped.id}*
${lista}

${catalogo.tipo === "tenis" ? "👟" : catalogo.icono} ${uni(ped.pares)} · *Total ${money(ped.total)}*${A.envioGratisDesde && ped.pares >= A.envioGratisDesde ? `\n🚚 *Domicilio GRATIS* (${A.envioGratisDesde}+ ${catalogo.tipo === "tenis" ? "pares" : "artículos"})` : ""}${lineaPremio}

Comprobante: ${url}

¿Me confirmas disponibilidad y forma de pago? 🙌`;
      await new Promise((r) => setTimeout(r, Math.max(0, DURACION_CAJA - (Date.now() - t0))));
      setOrderSt({ fase: "listo", clave: j.clave, id: ped.id, total: ped.total, pares: ped.pares, unidades: uni(ped.pares), img, url, waLink: waUrl(A.whatsapp, msg) });
    } catch (e) {
      setOrderSt(null);
      toast((e as Error).message);
    }
  };
  const sendOrder = () => {
    if (orderSt?.fase !== "listo") return;
    window.open(orderSt.waLink, "_blank");
    enviado.current = true;
    ponerActividad("🎉 Envió su pedido por WhatsApp");
    clear();
    setTimeout(() => { setOrderSt(null); toast("¡Gracias! Te responderemos por WhatsApp 🙌"); }, 400);
  };

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex items-baseline justify-between">
        <h2 className="mb-3.5 mt-5 font-display text-[21px] font-extrabold uppercase tracking-wide">Tu pedido</h2>
        {n > 0 && <span className="font-semibold text-muted">{uni(n)}</span>}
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
              <span>{uni(n)}</span>
              <AnimatePresence>{before - total + descuento > 0 && <motion.span initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }}>Ahorras <b className="text-sale"><Ticker value={before - total + descuento} /></b></motion.span>}</AnimatePresence>
            </div>
            <AnimatePresence>
              {premio && (
                <motion.div key="premio" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, height: 0 }}
                  className={`flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-[13px] ${premioAplica ? "bg-amber-50 text-amber-900" : "bg-soft text-muted"}`}>
                  <span>🎁 <b>Premio ruleta: {premio.texto}</b><br /><small>{faltaMinimo ? `Agrega ${money(faltaMinimo)} más para usarlo` : detallePremio(premio)}</small></span>
                  {premioAplica && (descuento ? <b className="whitespace-nowrap text-[15px]">-{money(descuento)}</b> : <b className="whitespace-nowrap">🚚 Gratis</b>)}
                </motion.div>
              )}
              {premio && premioAplica && premio.tipo !== "envio" && okLines.length > 1 && (
                <motion.div key="par" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-xl border border-amber-200 bg-white px-3 py-2.5 text-[13px]">
                  <label htmlFor="par-premio" className="mb-1.5 block font-semibold">¿A qué par le aplicas tu premio?</label>
                  <select id="par-premio" value={parKey} onChange={(e) => setPar(e.target.value)} className="h-10 w-full rounded-lg border border-line bg-white px-2 text-[13.5px] font-medium">
                    {okLines.map((l) => {
                      const k = `${l.p.id}|${l.talla}`;
                      return <option key={k} value={k}>{l.p.nombre} · talla {l.talla} · {money(l.precio)} (−{money(descuentoPremio(premio, l.precio))})</option>;
                    })}
                  </select>
                </motion.div>
              )}
            </AnimatePresence>
            {!premio && ruletaOn && puedeGirar && (
              <button onClick={() => abrirRuleta(true)} className="flex items-center justify-between gap-2 rounded-xl bg-gradient-to-r from-amber-100 to-orange-100 px-3 py-2.5 text-left text-[13px] font-semibold text-amber-900">
                <span>🎡 Gira la ruleta y gana un descuento para este pedido</span><span className="rounded-lg bg-white/70 px-2 py-1 text-[12px]">Girar</span>
              </button>
            )}
            <div className="flex items-center justify-between text-[17px]"><span>Total</span><Ticker value={total - descuento} className="text-2xl font-extrabold" /></div>
            <EnvioGratis n={n} todoGratis={(lines.length > 0 && lines.every((l) => l.p.domicilioGratis)) || (premioAplica && premio?.tipo === "envio")} />

            <div ref={form} onFocusCapture={() => setEscribiendo(true)} className="rounded-xl bg-bg p-3.5">
              <div className="mb-2.5 flex items-center justify-between text-sm font-semibold">
                <span>📦 Tus datos para el envío</span>
                <AnimatePresence mode="wait">
                  {faltan ? (
                    <motion.small key="f" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="font-medium text-muted">{REQUERIDOS - faltan}/{REQUERIDOS} completos</motion.small>
                  ) : (
                    <motion.small key="ok" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} className="flex items-center gap-1 font-semibold text-wa"><Check size={14} />Listo</motion.small>
                  )}
                </AnimatePresence>
              </div>
              <div className="grid gap-2.5">
                {CAMPOS.map(({ k, label, ph, ac, tipo, opcional }) => {
                  const err = (verErrores || tocados[k]) && errores[k];
                  const ok = !errores[k] && cliente[k];
                  return (
                    <label key={k} className="grid gap-1">
                      <span className="text-[12.5px] font-semibold">{label} {opcional ? <span className="font-normal text-muted">(opcional)</span> : <span className="text-sale">*</span>}</span>
                      {k === "ciudad" ? (
                        <CiudadPicker gps value={cliente.ciudad ?? ""} invalido={!!err} placeholder="Busca tu ciudad o toca Detectar"
                          onChange={(v) => setCliente({ ciudad: v })}
                          onUbicacion={(u) => { if (u.direccion && !useCart.getState().cliente.direccion) setCliente({ direccion: u.direccion }); }}
                          onBlur={() => setTocados((t) => ({ ...t, ciudad: true }))}
                          inputClassName={`h-11 w-full rounded-xl border bg-card pl-3 outline-none transition ${err ? "border-sale bg-red-50/60 focus:border-sale" : ok ? "border-wa/60 focus:border-ink" : "border-line focus:border-ink"}`} />
                      ) : (
                      <span className="relative">
                        <input name={k} value={cliente[k] ?? ""} placeholder={ph} autoComplete={ac} type={tipo || "text"} inputMode={tipo === "tel" ? "tel" : undefined}
                          maxLength={k === "nota" ? 200 : k === "direccion" ? 160 : 80} aria-invalid={!!err}
                          onChange={(e) => setCliente({ [k]: e.target.value })}
                          onBlur={() => { setTocados((t) => ({ ...t, [k]: true })); if (k === "celular" && !errores.celular) setCliente({ celular: celularVisible(cliente.celular) }); }}
                          className={`h-11 w-full rounded-xl border bg-card pl-3 pr-9 outline-none transition ${err ? "border-sale bg-red-50/60 focus:border-sale" : "border-line focus:border-ink"}`} />
                        <AnimatePresence>
                          {(err || ok) && (
                            <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className={`absolute right-3 top-1/2 -translate-y-1/2 ${err ? "text-sale" : "text-wa"}`}>
                              {err ? <AlertCircle size={17} /> : <Check size={17} />}
                            </motion.span>
                          )}
                        </AnimatePresence>
                      </span>
                      )}
                      {k === "direccion" && (
                        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <button type="button" onClick={dirPorGps} disabled={ubicandoDir}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-card px-2.5 py-1.5 text-[12.5px] font-semibold disabled:opacity-60">
                            {ubicandoDir ? <Loader2 size={14} className="animate-spin" /> : <LocateFixed size={14} />}{ubicandoDir ? "Ubicando…" : "Usar mi ubicación (GPS)"}
                          </button>
                          {avisoDir && <small className="text-[12px] text-muted">{avisoDir}</small>}
                        </span>
                      )}
                      <AnimatePresence>
                        {err && <motion.small initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden text-[12px] font-medium text-sale">{errores[k]}</motion.small>}
                      </AnimatePresence>
                    </label>
                  );
                })}
              </div>
            </div>

            {resaltar && !faltan && (
              <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="text-center text-[13px] font-semibold text-wa">✅ ¡Listo! Ahora toca el botón verde para enviar tu pedido 👇</motion.p>
            )}
            <motion.button onClick={() => order()} whileTap={{ scale: 0.97 }} whileHover={{ scale: 1.01 }}
              animate={resaltar ? { scale: [1, 1.035, 1] } : undefined} transition={resaltar ? { repeat: Infinity, duration: 1.4, repeatDelay: 0.6 } : undefined}
              className="relative flex h-[58px] items-center justify-center gap-2 overflow-hidden rounded-xl bg-wa text-[15.5px] font-semibold text-white shadow-[0_8px_22px_rgba(31,168,85,.35)]">
              <motion.span className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent"
                animate={{ x: ["-150%", "350%"] }} transition={{ repeat: Infinity, duration: 2.4, ease: "easeInOut", repeatDelay: 1 }} />
              <WhatsAppIcon /> Solicitar pedido por WhatsApp
            </motion.button>
            <AvisoPoliticas />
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

      <AlertaTalla open={alertaTalla} lineas={lines.filter((l) => l.ok)} onClose={() => setAlertaTalla(false)}
        onConfirmar={() => { setAlertaTalla(false); order(true); }} />
      <OrderSuccess state={orderSt} onSend={sendOrder} onClose={() => setOrderSt(null)} />
      <ConfirmDialog open={confirm} danger title="¿Vaciar el pedido?" text={`Se quitarán ${uni(n)} de tu pedido.`} confirmLabel="Sí, vaciar"
        onCancel={() => setConfirm(false)} onConfirm={() => { clear(); setConfirm(false); toast("Pedido vaciado"); }} />
    </div>
  );
}
