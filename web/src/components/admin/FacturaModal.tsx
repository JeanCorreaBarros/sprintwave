"use client";
import { Download, Loader2, Share2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Modal } from "../ui/Modal";
import { Btn, Field, inputCls, Segmented, Switch } from "./ui";
import { calcularDomicilio, DOMICILIOS_DEFAULT } from "@/lib/domicilios";
import { datosMensajes } from "./MensajesPedido";
import { useAdmin } from "./AdminData";
import { drawFactura, MENSAJES, type DatosFactura } from "@/lib/facturaCanvas";
import { money } from "@/lib/format";
import { downloadCanvas, shareCanvas } from "@/lib/promoCanvas";

// lo que se recuerda por catálogo (el domicilio no: cambia en cada pedido)
type Prefs = { sub: string; lema: string };
const leer = (k: string): Partial<Prefs> => {
  try { const { sub, lema } = JSON.parse(localStorage.getItem("factura-" + k) || "{}"); return { ...(sub !== undefined && { sub }), ...(lema !== undefined && { lema }) }; } catch { return {}; }
};

/** Recibo tipo tirilla: tenis con el logo de la tienda; los demás catálogos con su logo y la tienda de marca de agua */
export function FacturaModal({ pedido, onClose }: { pedido: (DatosFactura & { catalogo?: string; premio?: { tipo: string } }) | null; onClose: () => void }) {
  const { yo, toast, A } = useAdmin();
  const cv = useRef<HTMLCanvasElement>(null);
  const [listo, setListo] = useState(false);
  const catId = pedido?.catalogo || "tenis";
  const tenis = catId === "tenis";
  const cat = yo?.catalogos.find((c) => c.id === catId);
  const [p, setP] = useState<Prefs>({ sub: "", lema: "ESTILO • CALIDAD • ACTITUD" });
  const [msg, setMsg] = useState<keyof typeof MENSAJES>("aceptado");
  // domicilio opcional: apagado por defecto; al prenderlo sugiere el valor de la zona del cliente
  const [conDom, setConDom] = useState(false);
  const [domicilio, setDomicilio] = useState(0);
  const [domiGratis, setDomiGratis] = useState<string[]>([]);
  useEffect(() => { datosMensajes().then((d) => setDomiGratis(d.domiGratis || [])).catch(() => {}); }, []);
  const sugerido = useMemo(() => {
    if (!pedido) return null;
    const pares = pedido.items.reduce((a, i) => a + i.qty, 0);
    const d = calcularDomicilio(A?.domicilios || DOMICILIOS_DEFAULT, pedido.cliente, pares, A?.envioGratisDesde || 0);
    // ganó "domicilio gratis" en la ruleta
    if (pedido.premio?.tipo === "envio") return { ...d, valor: 0, gratis: true };
    // todos los productos traen domicilio gratis (1.1)
    const ids = (pedido.items as { id?: string }[]).map((i) => i.id || "");
    return ids.length && ids.every((id) => domiGratis.includes(id)) ? { ...d, valor: 0, gratis: true } : d;
  }, [pedido, A?.domicilios, A?.envioGratisDesde, domiGratis]);
  const gratis = conDom && !!sugerido?.gratis && !domicilio;

  useEffect(() => {
    if (!pedido) return;
    setP({ sub: tenis ? "" : cat?.nombre || "", lema: "ESTILO • CALIDAD • ACTITUD", ...leer(catId) });
    setConDom(false); setDomicilio(0);
    setMsg(pedido.estado === "enviado" ? "enviado" : pedido.estado === "entregado" ? "entregado" : pedido.estado === "pagado" ? "pagado" : "aceptado");
  }, [pedido, catId, tenis, cat?.nombre]);

  useEffect(() => {
    if (!pedido || !yo) return;
    try { localStorage.setItem("factura-" + catId, JSON.stringify(p)); } catch {}
    setListo(false);
    const t = yo.tienda;
    const id = setTimeout(async () => {
      if (!cv.current) return;
      await drawFactura(cv.current, pedido, {
        logo: tenis ? t.logo : cat?.logo || t.logo,
        nombre: tenis || !cat?.logo ? t.nombre : cat.nombre,
        sub: p.sub, lema: p.lema, domicilio: conDom ? domicilio : 0, domicilioGratis: gratis,
        marcaAgua: tenis ? null : { logo: t.logo, nombre: t.nombre },
        mensaje: MENSAJES[msg],
        unidad: (n) => (tenis ? `${n} par${n === 1 ? "" : "es"}` : `${n} und.`),
      });
      setListo(true);
    }, 120);
    return () => clearTimeout(id);
  }, [pedido, yo, p, msg, tenis, cat, catId, conDom, domicilio, gratis]);

  const prender = (v: boolean) => {
    setConDom(v);
    if (v && !domicilio && sugerido?.valor && !sugerido.gratis) setDomicilio(sugerido.valor);
  };

  const nombre = `recibo-${pedido?.id}.jpg`;
  return (
    <Modal open={!!pedido} onClose={onClose} title={`Recibo · Pedido #${pedido?.id}`} wide>
      <div className="grid gap-3 text-neutral-900">
        <div className="rounded-xl border border-neutral-200 bg-white p-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <Switch on={conDom} onChange={prender} label="Incluir domicilio en el recibo" />
            {conDom && (
              <div className="relative ml-auto w-40">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">$</span>
                <input inputMode="numeric" autoFocus value={domicilio ? domicilio.toLocaleString("es-CO") : ""} placeholder={gratis ? "Gratis" : "0"}
                  className={`${inputCls} py-2 pl-6`} aria-label="Valor del domicilio"
                  onChange={(e) => setDomicilio(Math.min(Number(e.target.value.replace(/\D/g, "")) || 0, 1e7))} />
              </div>
            )}
          </div>
          {sugerido && (
            <p className="mt-2 text-[12.5px] text-neutral-500">
              {sugerido.gratis
                ? <>🎉 Este pedido tiene <b>domicilio gratis</b>{conDom && !domicilio ? " y así saldrá en el recibo" : ""}.</>
                : sugerido.valor !== null
                  ? <>Sugerido para <b>{sugerido.zona}</b>: {money(sugerido.valor)}
                    {conDom && domicilio !== sugerido.valor && <button type="button" onClick={() => setDomicilio(sugerido.valor || 0)} className="ml-2 font-semibold text-emerald-700 underline underline-offset-2">Usar</button>}</>
                  : <>No hay valor guardado para <b>{sugerido.zona}</b>: escríbelo a mano.</>}
              {conDom && <> El total del recibo suma el domicilio.</>}
            </p>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Subtítulo bajo el logo"><input value={p.sub} onChange={(e) => setP({ ...p, sub: e.target.value })} placeholder="ESSENTIALS" className={inputCls} /></Field>
          <Field label="Lema de la franja"><input value={p.lema} onChange={(e) => setP({ ...p, lema: e.target.value })} className={inputCls} /></Field>
        </div>
        <div className="overflow-x-auto"><Segmented id="msg-fact" value={msg} onChange={setMsg} options={[["aceptado", "Aceptado"], ["pagado", "Pago recibido"], ["enviado", "Enviado"], ["entregado", "Entregado"]]} /></div>
        <div className="relative grid max-h-[52vh] place-items-center overflow-y-auto rounded-2xl bg-neutral-100 p-2">
          <canvas ref={cv} className="w-full max-w-[400px]" />
          {!listo && <Loader2 className="absolute top-8 animate-spin text-neutral-500" />}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Btn variant="ghost" disabled={!listo} onClick={() => cv.current && downloadCanvas(cv.current, nombre)}><Download size={16} />Descargar</Btn>
          <Btn variant="green" disabled={!listo} onClick={async () => { if (cv.current && !(await shareCanvas(cv.current, nombre, `Recibo de tu pedido #${pedido?.id}`))) toast("Descargado: envíalo por WhatsApp como imagen"); }}>
            <Share2 size={16} />Compartir
          </Btn>
        </div>
      </div>
    </Modal>
  );
}
