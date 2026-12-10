"use client";
import { ArrowUp, FileText, MessageCircle, Ruler, ShieldCheck, Truck } from "lucide-react";
import { waUrl } from "@/lib/format";
import { useCatalog } from "./context";
import { IconoRed, useRedes } from "./RedesSociales";

/** Pie de página solo para PC (en el celular la tienda se siente como app, sin footer) */
export function FooterWeb() {
  const { A, go, catalogo, catalogos } = useCatalog();
  const redes = useRedes();
  const tenis = catalogo.tipo === "tenis";
  const wa = A.whatsappVisible || A.whatsapp;
  const pol = A.politicas;
  const link = "text-left text-[14px] text-white/70 transition hover:text-white";
  const subir = () => window.scrollTo({ top: 0, behavior: "smooth" });

  return (
    <footer className="mt-16 hidden bg-[#0f0f10] text-white md:block">
      {A.envioGratisDesde ? (
        <div className="border-b border-white/10">
          <div className="mx-auto grid max-w-[1180px] grid-cols-3 gap-6 px-4 py-6 text-[13.5px]">
            <p className="flex items-center gap-3"><Truck size={22} className="text-white/60" /><span><b className="block">Domicilio GRATIS</b><span className="text-white/60">llevando {A.envioGratisDesde} {tenis ? "pares" : "artículos"} o más</span></span></p>
            <p className="flex items-center gap-3"><MessageCircle size={22} className="text-white/60" /><span><b className="block">Pide por WhatsApp</b><span className="text-white/60">te asesoramos al instante</span></span></p>
            <p className="flex items-center gap-3"><ShieldCheck size={22} className="text-white/60" /><span><b className="block">Compra segura</b><span className="text-white/60">confirmamos antes de despachar</span></span></p>
          </div>
        </div>
      ) : null}

      <div className="mx-auto grid max-w-[1180px] grid-cols-[1.4fr_1fr_1fr_1fr] gap-10 px-4 py-12">
        <div>
          {A.logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <span className="inline-block rounded-2xl bg-white px-4 py-2.5"><img src={A.logo} alt={A.nombre} className="h-12 max-w-[200px] object-contain" /></span>
          ) : <b className="font-display text-2xl tracking-[.2em]">{A.nombre}</b>}
          {A.eslogan && <p className="mt-4 max-w-xs text-[14px] leading-relaxed text-white/60">{A.eslogan}</p>}
          {redes.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2">
              {redes.map((r) => (
                <a key={r.id} href={r.url} target="_blank" rel="noopener" aria-label={r.nombre} title={r.etiqueta}
                  className="grid size-10 place-items-center rounded-full bg-white/10 transition hover:scale-110 hover:bg-white hover:text-black"><IconoRed id={r.id} size={18} /></a>
              ))}
            </div>
          )}
        </div>

        <nav className="grid content-start gap-2.5">
          <b className="mb-1 text-[12px] uppercase tracking-[.18em] text-white/40">Comprar</b>
          <button className={link} onClick={() => { go("home"); subir(); }}>Inicio</button>
          <button className={link} onClick={() => { go("shop"); subir(); }}>Ver todo el catálogo</button>
          <button className={link} onClick={() => { go("shop", { promo: true }); subir(); }}>🔥 Promociones</button>
          {catalogos.length > 1 && catalogos.filter((c) => c.id !== catalogo.id).map((c) => (
            <a key={c.id} href={c.id === "tenis" ? "/" : `/c/${c.id}`} className={link}>{c.icono} {c.nombre}</a>
          ))}
          <button className={link} onClick={() => { go("bag"); subir(); }}>Mi pedido</button>
        </nav>

        <nav className="grid content-start gap-2.5">
          <b className="mb-1 text-[12px] uppercase tracking-[.18em] text-white/40">Ayuda</b>
          {tenis && <button className={`${link} inline-flex items-center gap-2`} onClick={() => { go("sizes"); subir(); }}><Ruler size={15} />Guía de tallas</button>}
          {pol?.activo !== false && <a href="/politicas" className={`${link} inline-flex items-center gap-2`}><FileText size={15} />Políticas y condiciones</a>}
          {wa && <a href={waUrl(A.whatsapp, "¡Hola! 👋 Tengo una pregunta.")} target="_blank" rel="noopener" className={`${link} inline-flex items-center gap-2`}><MessageCircle size={15} />Preguntas por WhatsApp</a>}
        </nav>

        <div className="grid content-start gap-2.5 text-[14px]">
          <b className="mb-1 text-[12px] uppercase tracking-[.18em] text-white/40">Contacto</b>
          {wa && <a href={waUrl(A.whatsapp, "¡Hola! 👋")} target="_blank" rel="noopener" className="font-semibold text-white hover:underline">WhatsApp {wa}</a>}
          <p className="text-white/60">Pedidos por WhatsApp, con entrega a domicilio.</p>
          {wa && (
            <a href={waUrl(A.whatsapp, "¡Hola! 👋 Quiero hacer un pedido.")} target="_blank" rel="noopener"
              className="mt-2 inline-flex w-fit items-center gap-2 rounded-full bg-[#25d366] px-4 py-2 text-[13.5px] font-bold text-white transition hover:brightness-110">
              <MessageCircle size={16} />Escríbenos
            </a>
          )}
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-[1180px] items-center justify-between px-4 py-5 text-[12.5px] text-white/45">
          <span>© {new Date().getFullYear()} {A.nombre}. Todos los derechos reservados.</span>
          <a href="/admin/login" rel="nofollow" className="ml-auto mr-2 rounded-full px-3 py-1.5 transition hover:bg-white/10 hover:text-white">Soy vendedor</a>
          <button onClick={subir} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 transition hover:bg-white/10 hover:text-white"><ArrowUp size={14} />Volver arriba</button>
        </div>
      </div>
    </footer>
  );
}
