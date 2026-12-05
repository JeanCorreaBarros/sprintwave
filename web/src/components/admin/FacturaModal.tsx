"use client";
import { Download, Loader2, Share2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Modal } from "../ui/Modal";
import { Btn, Field, inputCls, Segmented } from "./ui";
import { useAdmin } from "./AdminData";
import { drawFactura, MENSAJES, type DatosFactura } from "@/lib/facturaCanvas";
import { money } from "@/lib/format";
import { downloadCanvas, shareCanvas } from "@/lib/promoCanvas";

type Prefs = { domicilio: number; sub: string; lema: string };
const leer = (k: string): Partial<Prefs> => { try { return JSON.parse(localStorage.getItem("factura-" + k) || "{}"); } catch { return {}; } };

/** Recibo tipo tirilla: tenis con el logo de la tienda; los demás catálogos con su logo y la tienda de marca de agua */
export function FacturaModal({ pedido, onClose }: { pedido: (DatosFactura & { catalogo?: string }) | null; onClose: () => void }) {
  const { yo, toast } = useAdmin();
  const cv = useRef<HTMLCanvasElement>(null);
  const [listo, setListo] = useState(false);
  const catId = pedido?.catalogo || "tenis";
  const tenis = catId === "tenis";
  const cat = yo?.catalogos.find((c) => c.id === catId);
  const [p, setP] = useState<Prefs>({ domicilio: 0, sub: "", lema: "ESTILO • CALIDAD • ACTITUD" });
  const [msg, setMsg] = useState<keyof typeof MENSAJES>("aceptado");
  const [domTxt, setDomTxt] = useState("");

  useEffect(() => {
    if (!pedido) return;
    const g = leer(catId);
    const base = { domicilio: 0, sub: tenis ? "" : cat?.nombre || "", lema: "ESTILO • CALIDAD • ACTITUD", ...g };
    setP(base); setDomTxt(base.domicilio ? money(base.domicilio) : "");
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
        sub: p.sub, lema: p.lema, domicilio: p.domicilio,
        marcaAgua: tenis ? null : { logo: t.logo, nombre: t.nombre },
        mensaje: MENSAJES[msg],
        unidad: (n) => (tenis ? `${n} par${n === 1 ? "" : "es"}` : `${n} und.`),
      });
      setListo(true);
    }, 120);
    return () => clearTimeout(id);
  }, [pedido, yo, p, msg, tenis, cat, catId]);

  const nombre = `recibo-${pedido?.id}.jpg`;
  return (
    <Modal open={!!pedido} onClose={onClose} title={`Recibo · Pedido #${pedido?.id}`} wide>
      <div className="grid gap-3 text-neutral-900">
        <div className="grid grid-cols-2 gap-2">
          <Field label="Domicilio"><input inputMode="numeric" value={domTxt} placeholder="$ 0 (sin domicilio)" className={inputCls}
            onChange={(e) => { const n = Number(e.target.value.replace(/\D/g, "")) || 0; setDomTxt(n ? money(n) : ""); setP({ ...p, domicilio: n }); }} /></Field>
          <Field label="Subtítulo bajo el logo"><input value={p.sub} onChange={(e) => setP({ ...p, sub: e.target.value })} placeholder="ESSENTIALS" className={inputCls} /></Field>
        </div>
        <Field label="Lema de la franja"><input value={p.lema} onChange={(e) => setP({ ...p, lema: e.target.value })} className={inputCls} /></Field>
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
