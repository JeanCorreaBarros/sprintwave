"use client";
import { AnimatePresence, motion } from "motion/react";
import { CalendarCheck, ChevronDown, PackageCheck, ShoppingBag, Truck } from "lucide-react";
import { useEffect, useState } from "react";
import { waUrl } from "@/lib/format";
import { DIAS, estimarEntrega, textoPolitica, type Politicas } from "@/lib/politicas";
import { WhatsAppIcon } from "../ui/WhatsAppIcon";

const fecha = (d: Date) => d.toLocaleDateString("es-CO", { weekday: "long", day: "numeric", month: "long" });
const corto = (d: Date) => d.toLocaleDateString("es-CO", { weekday: "short", day: "numeric", month: "short" });

/** Línea de tiempo: confirmas → se realiza el pedido → llega. Con fechas reales de hoy. */
function Entrega({ p }: { p: Politicas }) {
  const [e, setE] = useState<ReturnType<typeof estimarEntrega> | null>(null);
  useEffect(() => { setE(estimarEntrega(p)); }, [p]); // en el navegador: usa la fecha del cliente
  const pasos = [
    { I: ShoppingBag, t: "Confirmas tu pedido", d: "hoy, con tu pago" },
    { I: CalendarCheck, t: `Se realiza el ${DIAS[p.diaPedidos]}`, d: e ? corto(e.pedido) : "…" },
    { I: Truck, t: "En camino", d: `${p.diasMin} a ${p.diasMax} días hábiles` },
    { I: PackageCheck, t: "¡Llega a tu casa!", d: e ? `${corto(e.desde)} – ${corto(e.hasta)}` : "…" },
  ];
  return (
    <section className="rounded-3xl bg-ink p-5 text-white md:p-7">
      <p className="text-[12px] font-bold uppercase tracking-[.18em] opacity-60">Tiempos de entrega</p>
      <h2 className="mt-1 font-display text-[26px] font-black leading-tight md:text-[32px]">
        {p.diasMin} a {p.diasMax} días hábiles<br /><span className="opacity-70">· pedidos todos los {DIAS[p.diaPedidos]}</span>
      </h2>
      <div className="relative mt-6 grid gap-4 md:grid-cols-4 md:gap-3">
        <div className="absolute bottom-5 left-[21px] top-5 w-0.5 bg-white/15 md:left-5 md:right-5 md:top-[21px] md:h-0.5 md:w-auto" />
        <motion.div className="absolute left-[21px] top-5 w-0.5 origin-top bg-white md:left-5 md:top-[21px] md:h-0.5 md:w-[calc(100%-40px)] md:origin-left"
          initial={{ scaleY: 0, scaleX: 0 }} animate={{ scaleY: 1, scaleX: 1 }} transition={{ duration: 1.6, ease: "easeInOut", delay: 0.3 }}
          style={{ bottom: 20 }} />
        {pasos.map(({ I, t, d }, i) => (
          <motion.div key={t} className="relative flex items-center gap-3 md:flex-col md:items-start md:gap-2"
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 + i * 0.4 }}>
            <motion.span className="grid size-11 shrink-0 place-items-center rounded-full bg-white text-ink"
              initial={{ scale: 0.6 }} animate={{ scale: [0.6, 1.15, 1] }} transition={{ delay: 0.3 + i * 0.4, duration: 0.5 }}><I size={20} /></motion.span>
            <span><b className="block text-[14.5px]">{t}</b><span className="text-[13px] opacity-70">{d}</span></span>
          </motion.div>
        ))}
      </div>
      {e && (
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2 }}
          className="mt-6 rounded-2xl bg-white/10 p-3.5 text-[14px] leading-relaxed">
          📅 Si confirmas tu pedido <b>hoy</b>, se realiza el <b>{fecha(e.pedido)}</b> y te llega aproximadamente entre el <b>{fecha(e.desde)}</b> y el <b>{fecha(e.hasta)}</b>.
          <span className="mt-1 block text-[12px] opacity-60">Días hábiles: lunes a viernes, sin contar festivos.</span>
        </motion.p>
      )}
    </section>
  );
}

function Seccion({ icono, titulo, texto, abierta }: { icono: string; titulo: string; texto: string; abierta: boolean }) {
  const [open, setOpen] = useState(abierta);
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-card">
      <button onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full items-center gap-3 px-4 py-4 text-left">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-soft text-lg">{icono || "📄"}</span>
        <h2 className="flex-1 text-[15.5px] font-bold">{titulo}</h2>
        <motion.span animate={{ rotate: open ? 180 : 0 }}><ChevronDown size={20} /></motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} transition={{ duration: 0.25 }}>
            <div className="whitespace-pre-line px-4 pb-4 pl-[68px] text-[14px] leading-relaxed text-[#444]">{texto}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function PoliticasVista({ p, tienda, whatsapp, logo }: { p: Politicas; tienda: string; whatsapp: string; logo: string }) {
  return (
    <div className="mx-auto max-w-3xl px-4 pb-16">
      <header className="flex items-center justify-between py-4">
        <a href="/" className="text-sm font-semibold underline underline-offset-4">← Volver a la tienda</a>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {logo ? <img src={logo} alt={tienda} className="h-10 object-contain" /> : <b className="font-display tracking-[.2em]">{tienda}</b>}
      </header>
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="mt-2 font-display text-[34px] font-black uppercase leading-none md:text-[44px]">Políticas y condiciones</h1>
        <p className="mt-2 text-[14px] text-muted">Todo lo que necesitas saber antes de comprar en {tienda}: tiempos, pagos, envíos, cambios y garantía.
          {p.actualizado && <> Última actualización: {p.actualizado}.</>}</p>
      </motion.div>
      <div className="mt-6"><Entrega p={p} /></div>
      <div className="mt-5 grid gap-2.5">
        {p.secciones.map((s, i) => <Seccion key={s.id + i} icono={s.icono} titulo={s.titulo} texto={textoPolitica(s.texto, p, tienda)} abierta={i < 2} />)}
      </div>
      {whatsapp && (
        <a href={waUrl(whatsapp, "¡Hola! 👋 Tengo una pregunta sobre las políticas de la tienda.")} target="_blank" rel="noopener"
          className="mt-6 flex h-[54px] items-center justify-center gap-2 rounded-xl bg-wa font-semibold text-white"><WhatsAppIcon /> ¿Dudas? Escríbenos</a>
      )}
      <p className="mt-6 text-center text-[12px] text-muted">Al enviar tu pedido aceptas estas políticas y condiciones.</p>
    </div>
  );
}
