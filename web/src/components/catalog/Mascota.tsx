"use client";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useCart } from "@/lib/cart";
import { pct, waUrl } from "@/lib/format";
import { MASCOTA_DEFAULT, type MensajeMascota } from "@/lib/mascota";
import { useCatalog } from "./context";

const CLAVE = "mascota-oculta";

/** Personaje animado abajo en la tienda que le habla al cliente: bienvenida, promos, tallas, WhatsApp */
export function Mascota({ oculto }: { oculto: boolean }) {
  const { A, productos, go, catalogo } = useCatalog();
  const m = { ...MASCOTA_DEFAULT, ...A.mascota };
  const enBolsa = useCart((s) => s.items.length);
  const quieto = useReducedMotion();
  const [listo, setListo] = useState(false);
  const [mini, setMini] = useState(false);
  const [i, setI] = useState(-1);          // mensaje actual (-1 = ninguno todavía)
  const [abierta, setAbierta] = useState(false);
  const [escribiendo, setEscribiendo] = useState(false);
  const [toque, setToque] = useState(0);   // para el saludo al cambiar de mensaje
  const espera = useRef(0);                // si cierra la burbuja, espera más para el siguiente

  // Mensajes que aplican a este catálogo, con los datos reales puestos
  const mensajes = useMemo(() => {
    const promos = productos.filter((p) => p.disponible && p.precioAntes);
    const vars: Record<string, string> = {
      tienda: A.nombre, promos: String(promos.length),
      descuento: promos.length ? `${Math.max(...promos.map(pct))}%` : "",
      catalogo: catalogo.nombre.toLowerCase(),
    };
    return m.mensajes.filter((x) => {
      if (x.accion === "tallas" && catalogo.tipo !== "tenis") return false;
      if ((x.accion === "promo" || /\{(promos|descuento)\}/.test(x.texto)) && !promos.length) return false;
      if (x.accion === "whatsapp" && !A.whatsapp) return false;
      return true;
    }).map((x) => ({ ...x, texto: x.texto.replace(/\{(\w+)\}/g, (t, k) => vars[k] ?? t) }));
  }, [m.mensajes, productos, A.nombre, A.whatsapp, catalogo]);

  useEffect(() => {
    try { setMini(sessionStorage.getItem(CLAVE) === "1"); } catch {}
    const t = setTimeout(() => setListo(true), 1200);
    return () => clearTimeout(t);
  }, []);

  // Muestra un mensaje: primero "escribiendo…", luego el texto; se cierra solo
  const mostrar = (n: number) => {
    setI(n); setAbierta(true); setEscribiendo(true); setToque((x) => x + 1);
    setTimeout(() => setEscribiendo(false), 900);
  };

  useEffect(() => {
    if (!m.activo || !listo || mini || oculto || !mensajes.length) return;
    const primera = i < 0;
    const t = setTimeout(() => {
      if (document.visibilityState !== "visible") return setToque((x) => x + 1);
      mostrar(primera ? 0 : (i + 1) % mensajes.length);
      espera.current = 0;
    }, primera ? 1500 : (m.cada + espera.current) * 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m.activo, listo, mini, oculto, mensajes.length, i, toque, m.cada]);

  // La burbuja se cierra sola después de unos segundos
  useEffect(() => {
    if (!abierta || escribiendo) return;
    const t = setTimeout(() => setAbierta(false), Math.min(9000, Math.max(5000, (m.cada - 2) * 1000)));
    return () => clearTimeout(t);
  }, [abierta, escribiendo, i, m.cada]);

  if (!m.activo || !mensajes.length) return null;
  const msg: MensajeMascota | undefined = mensajes[Math.max(0, i) % mensajes.length];
  const der = m.lado === "der";
  const bottom = enBolsa ? "calc(136px + env(safe-area-inset-bottom))" : "calc(76px + env(safe-area-inset-bottom))";

  const accion = () => {
    if (!msg) return;
    setAbierta(false);
    if (msg.accion === "tienda") go("shop");
    else if (msg.accion === "promo") go("shop", { promo: true });
    else if (msg.accion === "tallas") go("sizes");
    else if (msg.accion === "whatsapp") window.open(waUrl(A.whatsapp, `¡Hola! 👋 Vengo de la tienda ${A.nombre} y tengo una pregunta.`), "_blank", "noopener");
  };
  const minimizar = (v: boolean) => {
    setMini(v); setAbierta(false);
    try { if (v) sessionStorage.setItem(CLAVE, "1"); else sessionStorage.removeItem(CLAVE); } catch {}
  };
  const boton = msg?.accion === "tienda" ? "Ver tienda →" : msg?.accion === "promo" ? "Ver promos →" : msg?.accion === "tallas" ? "Medir mi talla →" : msg?.accion === "whatsapp" ? "Escribir →" : "";

  return (
    <AnimatePresence>
      {listo && !oculto && (
        <motion.div key={mini ? "mini" : "full"} className={`pointer-events-none fixed z-[28] ${der ? "right-2 md:right-5" : "left-2 md:left-5"}`} style={{ bottom }}
          initial={{ opacity: 0, y: 60 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 60 }} transition={{ type: "spring", damping: 18, stiffness: 180 }}>
          {mini ? (
            // Minimizado: solo la carita asomada; al tocarla vuelve
            <motion.button onClick={() => minimizar(false)} aria-label={`Mostrar a ${m.nombre || "la mascota"}`} whileTap={{ scale: 0.9 }}
              className="pointer-events-auto grid size-14 place-items-center overflow-hidden rounded-full border-2 border-white bg-card shadow-lg">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={m.imagen} alt="" className="size-[150%] max-w-none object-cover object-top" />
            </motion.button>
          ) : (
            <div className={`flex flex-col ${der ? "items-end" : "items-start"}`}>
              <AnimatePresence>
                {abierta && msg && (
                  <motion.div key={`${i}-${toque}`} role="status" aria-live="polite"
                    initial={{ opacity: 0, y: 10, scale: 0.85 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 6, scale: 0.9 }}
                    transition={{ type: "spring", damping: 20, stiffness: 300 }} style={{ originX: der ? 1 : 0, originY: 1 }}
                    className={`pointer-events-auto relative mb-1 w-[min(250px,calc(100vw-40px))] rounded-2xl border border-line bg-card p-3 pr-8 text-[13.5px] leading-snug shadow-[0_10px_30px_rgba(0,0,0,.18)] ${der ? "mr-6" : "ml-6"}`}>
                    {m.nombre && <b className="mb-0.5 block text-[11px] uppercase tracking-wider text-muted">{m.nombre}</b>}
                    {escribiendo ? (
                      <span className="flex h-5 items-center gap-1" aria-label="Escribiendo">
                        {[0, 1, 2].map((k) => <motion.span key={k} className="size-1.5 rounded-full bg-ink/60" animate={{ y: [0, -4, 0] }} transition={{ duration: 0.6, repeat: Infinity, delay: k * 0.12 }} />)}
                      </span>
                    ) : (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                        <p>{msg.texto}</p>
                        {boton && <button onClick={accion} className="mt-2 rounded-lg bg-ink px-3 py-1.5 text-[12.5px] font-bold text-white active:scale-95 transition">{boton}</button>}
                      </motion.div>
                    )}
                    <button onClick={() => { setAbierta(false); espera.current = m.cada * 2; }} aria-label="Cerrar mensaje"
                      className="absolute right-1.5 top-1.5 grid size-6 place-items-center rounded-full text-muted hover:bg-soft"><X size={14} /></button>
                    {/* colita de la burbuja */}
                    <span className={`absolute -bottom-[7px] size-3.5 rotate-45 border-b border-r border-line bg-card ${der ? "right-8" : "left-8"}`} />
                  </motion.div>
                )}
              </AnimatePresence>
              <div className="relative">
                <motion.button onClick={() => (abierta ? setAbierta(false) : mostrar((Math.max(0, i) + (i < 0 ? 0 : 1)) % mensajes.length))}
                  aria-label={`${m.nombre || "Mascota"}: ver mensaje`} className="pointer-events-auto block w-[92px] md:w-[124px]"
                  animate={quieto ? undefined : { y: [0, -6, 0] }} transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
                  whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.92 }}>
                  <motion.img key={toque} src={m.imagen} alt={m.nombre || "Mascota de la tienda"} draggable={false}
                    className="w-full select-none drop-shadow-[0_8px_14px_rgba(0,0,0,.28)]"
                    initial={quieto ? false : { rotate: 0 }} animate={quieto ? undefined : { rotate: [0, -7, 6, -3, 0] }} transition={{ duration: 0.7 }} />
                </motion.button>
                <button onClick={() => minimizar(true)} aria-label="Ocultar mascota"
                  className={`pointer-events-auto absolute top-0 grid size-6 place-items-center rounded-full border border-line bg-card text-muted shadow ${der ? "left-0" : "right-0"}`}><X size={13} /></button>
              </div>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
