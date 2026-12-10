"use client";
import { AnimatePresence, motion } from "motion/react";
import { RefreshCw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { api, useAdmin } from "@/components/admin/AdminData";
import { Btn, Card, inputCls, Page, Stat, Switch } from "@/components/admin/ui";
import type { EstadoEscaneo, Fuente, ResumenEscaneo } from "@/lib/types";

const STAGES: Record<string, string> = { catalogo: "Recorriendo el catálogo…", productos: "Leyendo productos, tallas y precios…", fotos: "Descargando fotos…" };
const NOMBRE: Record<Fuente, string> = { t1: "Tienda 1", t2: "Tienda 2" };

const cuando = (iso?: string | null) => {
  if (!iso) return "Nunca escaneada";
  const d = new Date(iso), h = Math.round((Date.now() - d.getTime()) / 36e5);
  return `${d.toLocaleDateString("es-CO", { day: "numeric", month: "short" })} · ${d.toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" })} (${h < 1 ? "hace menos de 1 h" : h < 48 ? `hace ${h} h` : `hace ${Math.round(h / 24)} días`})`;
};

export default function Dashboard() {
  const { A, productos, actualizado, reload, toast } = useAdmin();
  const [scan, setScan] = useState<EstadoEscaneo | null>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const was = useRef(false);
  useEffect(() => {
    const es = new EventSource("/api/admin/scan");
    es.onmessage = (e) => {
      const s: EstadoEscaneo = JSON.parse(e.data);
      setScan(s);
      if (was.current && !s.corriendo) { reload(); if (s.resultado) toast(`${NOMBRE[s.fuente || "t1"]} actualizada ✔`); }
      was.current = s.corriendo;
    };
    return () => es.close();
  }, [reload, toast]);
  useEffect(() => { logRef.current?.scrollTo({ top: 1e9 }); }, [scan?.log.length]);

  const activa = (f: Fuente) => (f === "t2" ? A?.fuente2Activa === true : A?.fuente1Activa !== false);
  const ocultos = new Set(A?.ocultos || []);
  const visibles = productos.filter((p) => activa(p.fuente || "t1"));
  const stock = visibles.filter((p) => p.disponible && !ocultos.has(p.id)).length;
  const promo = visibles.filter((p) => p.precioAntes).length;
  const w = scan ? ({ catalogo: [0, 10], productos: [10, 60], fotos: [70, 30] } as Record<string, number[]>)[scan.etapa] || [0, 0] : [0, 0];
  const pct = scan?.corriendo ? w[0] + (scan.total ? (scan.hecho / scan.total) * w[1] : 0) : scan?.resultado ? 100 : 0;
  const d = actualizado ? new Date(actualizado) : null;
  const ago = d ? Math.round((Date.now() - d.getTime()) / 36e5) : 0;
  const ult = Math.min(...[A?.ultimoEscaneo?.fecha, A?.ultimoEscaneo2?.fecha].filter(Boolean).map((x) => new Date(x!).getTime()), Infinity);
  const prox = A?.autoEscaneo && ult < Infinity ? Math.max(ult + A.autoEscaneo * 36e5, Date.now() + 5 * 60e3) : 0;
  const proximo = prox ? new Date(prox).toLocaleString("es-CO", { weekday: "short", hour: "numeric", minute: "2-digit" }) : "";

  return (
    <Page title="Panel de administración" sub="Escanea tus tiendas proveedoras para actualizar productos, tallas, stock y precios.">
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Productos" value={visibles.length} sub={productos.length > visibles.length ? `${productos.length - visibles.length} de tiendas apagadas` : ocultos.size ? `${ocultos.size} oculto(s)` : "todos visibles"} />
        <Stat label="Con stock" value={stock} sub="visibles para el cliente" />
        <Stat label="En promoción" value={promo} sub="con descuento de la tienda" />
        <Stat label="Actualizado" value={<span className="text-[18px]">{d ? d.toLocaleDateString("es-CO", { day: "numeric", month: "short" }) + " · " + d.toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" }) : "Nunca"}</span>}
          sub={d ? (ago < 1 ? "hace menos de 1 hora" : ago < 48 ? `hace ${ago} h` : `hace ${Math.round(ago / 24)} días`) : "Escanea para empezar"} />
      </div>

      <Card title="🔄 Tiendas proveedoras">
        <div className="grid gap-3 lg:grid-cols-2">
          {(["t1", "t2"] as Fuente[]).map((f) => (
            <TiendaFuente key={f} f={f} activa={activa(f)} scan={scan}
              url={(f === "t2" ? A?.urlTienda2 : A?.urlTienda) || ""}
              ultimo={f === "t2" ? A?.ultimoEscaneo2 : A?.ultimoEscaneo}
              cantidad={productos.filter((p) => (p.fuente || "t1") === f).length} />
          ))}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-neutral-50 p-3 text-sm">
          <b>⏱️ Actualizar solo:</b>
          <select value={A?.autoEscaneo ?? 6} onChange={async (e) => {
            const v = Number(e.target.value);
            try { await api("/api/admin/settings", { autoEscaneo: v }); await reload(); toast(v ? `Se actualizarán solas cada ${v} h` : "Actualización automática apagada"); }
            catch (er) { toast((er as Error).message, "err"); }
          }} className="h-9 rounded-lg border border-neutral-200 bg-white px-2 font-semibold">
            <option value={0}>Apagado</option>
            {[1, 3, 6, 12, 24].map((h) => <option key={h} value={h}>Cada {h} hora{h > 1 ? "s" : ""}</option>)}
          </select>
          <span className="text-neutral-500">{!A?.autoEscaneo ? "Solo cuando le des a “Escanear”." : !A.urlTienda && !A.urlTienda2 ? "Escanea una vez para guardar el link." : proximo ? `Próximo: ${proximo} (cada tienda con link, una a la vez)` : ""}</span>
        </div>
        <p className="mt-2 text-[12.5px] text-neutral-500">Pega el link de la tienda (Jumpseller o Shopify). Lee referencias, marcas, tallas con stock, precios con descuento y fotos. De las tiendas Shopify solo se traen tenis con tallas disponibles. Las fotos ya descargadas no se vuelven a bajar y tus reglas de precios se aplican solas.</p>

        <AnimatePresence>
          {scan && (scan.corriendo || scan.log.length > 0) && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <div className="mb-2 mt-4 h-2.5 overflow-hidden rounded-full bg-neutral-100">
                <motion.div className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-600" animate={{ width: `${pct}%` }} transition={{ ease: "easeOut" }} />
              </div>
              <div className="mb-2 flex justify-between gap-2 text-sm">
                <b>{NOMBRE[scan.fuente || "t1"]}: {scan.error ? `❌ ${scan.error}` : !scan.corriendo && scan.resultado ? `✅ Listo: ${scan.resultado.total} productos (${scan.resultado.conStock} con stock, ${scan.resultado.enPromo} en promo)` : STAGES[scan.etapa] || ""}</b>
                <span className="text-neutral-500">{scan.corriendo && scan.total ? `${scan.hecho} / ${scan.total}` : ""}</span>
              </div>
              <div ref={logRef} className="max-h-44 overflow-auto whitespace-pre-wrap rounded-xl bg-neutral-950 p-3 font-mono text-xs leading-relaxed text-emerald-200">{scan.log.join("\n")}</div>
            </motion.div>
          )}
        </AnimatePresence>
      </Card>

      <Card title="🔒 Qué ve tu cliente y qué no">
        <ul className="grid gap-1.5 text-sm text-neutral-600">
          <li>✅ Ve: tus precios de venta (con tus reglas), tallas, fotos, tu logo y tu WhatsApp.</li>
          <li>🚫 Nunca ve: el link ni el nombre de tus proveedores, de qué tienda viene cada producto, tu costo, el descuento mayorista ni tus márgenes.</li>
          <li>🔐 Este panel está protegido con contraseña.</li>
        </ul>
      </Card>
    </Page>
  );
}

/** Una tienda proveedora: su link, escanear y el interruptor para mostrar u ocultar sus productos */
function TiendaFuente({ f, activa, url: guardada, ultimo, cantidad, scan }: {
  f: Fuente; activa: boolean; url: string; ultimo?: ResumenEscaneo | null; cantidad: number; scan: EstadoEscaneo | null;
}) {
  const { A, reload, toast } = useAdmin();
  const [url, setUrl] = useState(guardada);
  const [desc, setDesc] = useState(String(A?.descuentoMayorista2 ?? 0));
  const [cambiando, setCambiando] = useState(false);
  useEffect(() => { if (guardada && !url) setUrl(guardada); }, [guardada]); // eslint-disable-line react-hooks/exhaustive-deps
  const corriendoAqui = !!scan?.corriendo && (scan.fuente || "t1") === f;
  const otraCorriendo = !!scan?.corriendo && !corriendoAqui;

  const prender = async (v: boolean) => {
    setCambiando(true);
    try {
      await api("/api/admin/settings", { [f === "t2" ? "fuente2Activa" : "fuente1Activa"]: v });
      await reload();
      toast(v ? `${NOMBRE[f]} visible en tu catálogo` : `${NOMBRE[f]} oculta: sus productos ya no se ven en la tienda`);
    } catch (e) { toast((e as Error).message, "err"); }
    finally { setCambiando(false); }
  };

  return (
    <div className={`grid content-start gap-2.5 rounded-xl border p-3.5 transition ${activa ? "border-neutral-200 bg-white" : "border-dashed border-neutral-300 bg-neutral-50"}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <b className="text-[15px]">{NOMBRE[f]}</b>
          <span className={`ml-2 rounded-full px-2 py-0.5 text-[11.5px] font-semibold ${activa ? "bg-emerald-50 text-emerald-700" : "bg-neutral-200 text-neutral-600"}`}>
            {activa ? `${cantidad} productos en tu catálogo` : `Oculta · ${cantidad} productos guardados`}
          </span>
        </div>
        <div className={cambiando ? "pointer-events-none opacity-60" : ""}><Switch on={activa} onChange={prender} label={activa ? "Mostrando" : "Apagada"} /></div>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder={f === "t2" ? "https://tienda-shopify.com/" : "https://tutienda.jumpseller.com/"} className={inputCls} />
        <Btn variant="green" disabled={!!scan?.corriendo || !url.trim()} onClick={() => api("/api/admin/scan", { url, fuente: f }).catch((e) => toast(e.message, "err"))}>
          <RefreshCw size={16} className={corriendoAqui ? "animate-spin" : ""} />{corriendoAqui ? "Escaneando…" : "Escanear"}
        </Btn>
      </div>
      <p className="text-[12.5px] text-neutral-500">
        {otraCorriendo ? "Espera a que termine el otro escaneo." : `Último escaneo: ${cuando(ultimo?.fecha)}`}
        {ultimo && !otraCorriendo ? ` · ${ultimo.conStock} con stock, ${ultimo.enPromo} en promo` : ""}
      </p>
      {f === "t2" && (
        <label className="flex flex-wrap items-center gap-2 text-[13px]">
          <span className="font-semibold">Tu descuento mayorista con esta tienda:</span>
          <input inputMode="numeric" value={desc} onChange={(e) => setDesc(e.target.value.replace(/[^\d.]/g, "").slice(0, 4))}
            onBlur={async () => { const v = Math.min(Number(desc) || 0, 90); if (v === (A?.descuentoMayorista2 ?? 0)) return; try { await api("/api/admin/settings", { descuentoMayorista2: v }); await reload(); toast(`Costo de la tienda 2: −${v}%`); } catch (e) { toast((e as Error).message, "err"); } }}
            className="h-8 w-16 rounded-lg border border-neutral-200 px-2 text-right font-semibold" />%
          <span className="text-neutral-500">(para calcular tu costo y tu ganancia; 0 si pagas el precio de la tienda)</span>
        </label>
      )}
      {!activa && <p className="text-[12.5px] font-medium text-amber-700">{f === "t2" && !A?.urlTienda2 ? "Empieza apagada: escanéala, revisa sus productos en Productos (filtro “Tienda 2”) y ajusta tus precios en Precios y promos. Cuando esté lista, préndela." : "Apagada: tus clientes no ven sus productos. Se sigue actualizando para que esté al día cuando la prendas."}</p>}
    </div>
  );
}
