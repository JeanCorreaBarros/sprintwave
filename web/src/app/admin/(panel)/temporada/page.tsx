"use client";
import { motion } from "motion/react";
import { Check, ExternalLink, Monitor, RotateCw, Save, Smartphone } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAdmin } from "@/components/admin/AdminData";
import { Btn, Card, Field, inputCls, Page, Segmented } from "@/components/admin/ui";
import { efectosIniciales, festividad, FESTIVIDADES, TEMPORADA_DEFAULT, type Intensidad, type Temporada } from "@/lib/temporada";

export default function TemporadaPage() {
  const { A, save, toast } = useAdmin();
  const [t, setT] = useState<Temporada | null>(null);
  const [disp, setDisp] = useState<"movil" | "pc">("movil");
  const [busy, setBusy] = useState(false);
  const [recarga, setRecarga] = useState(0);
  const guardado = useRef("");
  const frame = useRef<HTMLIFrameElement>(null);
  const caja = useRef<HTMLDivElement>(null);
  const [ancho, setAncho] = useState(400);

  useEffect(() => { if (A && !t) { const x = { ...TEMPORADA_DEFAULT, ...A.temporada }; setT(x); guardado.current = JSON.stringify(x); } }, [A, t]);

  // Vista previa: le manda a la tienda (iframe) la temporada que estás armando, sin guardarla
  const enviar = useCallback(() => {
    if (t) frame.current?.contentWindow?.postMessage({ tipo: "temporada-preview", t }, location.origin);
  }, [t]);
  useEffect(() => { enviar(); }, [enviar]);
  useEffect(() => {
    const on = (e: MessageEvent) => { if (e.origin === location.origin && e.data?.tipo === "temporada-lista") enviar(); };
    addEventListener("message", on);
    return () => removeEventListener("message", on);
  }, [enviar]);
  useEffect(() => {
    const el = caja.current; if (!el) return;
    const ro = new ResizeObserver(() => setAncho(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, [t === null]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!A || !t) return null;
  const f = festividad(t.activa);
  const cambios = JSON.stringify(t) !== guardado.current;
  const set = (p: Partial<Temporada>) => setT({ ...t, ...p });
  const elegir = (id: string) => {
    const nf = festividad(id);
    set({ activa: id, efectos: nf ? efectosIniciales(nf) : [], mensaje: "" });
  };
  const toggle = (id: string) => set({ efectos: t.efectos.includes(id) ? t.efectos.filter((x) => x !== id) : [...t.efectos, id] });
  const guardar = async () => {
    setBusy(true);
    try {
      const a = await save({ temporada: t });
      const x = { ...TEMPORADA_DEFAULT, ...a.temporada };
      setT(x); guardado.current = JSON.stringify(x);
      toast(x.activa ? `${festividad(x.activa)?.icono} ${festividad(x.activa)?.nombre} activa en tu tienda ✔` : "Temporada apagada ✔");
    } catch (e) { toast((e as Error).message, "err"); }
    finally { setBusy(false); }
  };

  // tamaño del iframe: se dibuja a tamaño real (celular 390 o PC 1280) y se escala a la caja
  const W = disp === "movil" ? 390 : 1280, H = disp === "movil" ? 780 : 800;
  const esc = Math.min(1, ancho / W);

  return (
    <Page title="Temporadas y festividades" sub="Dale vida a tu tienda en Navidad, Halloween, Amor y Amistad… Elige la festividad, las animaciones y mira cómo queda."
      actions={<Btn onClick={guardar} disabled={!cambios || busy}><Save size={16} />{busy ? "Guardando…" : cambios ? "Publicar en mi tienda" : "Publicado"}</Btn>}>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        <div>
          <Card title="1. Elige la festividad">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              <motion.button whileTap={{ scale: 0.96 }} onClick={() => elegir("")}
                className={`relative rounded-2xl border-2 p-3 text-left transition ${!t.activa ? "border-neutral-900 bg-neutral-50" : "border-neutral-200 hover:border-neutral-400"}`}>
                <span className="text-2xl">🚫</span>
                <b className="mt-1 block text-[13.5px]">Ninguna</b>
                <small className="text-neutral-500">Tienda normal</small>
                {!t.activa && <Check size={16} className="absolute right-2 top-2" />}
              </motion.button>
              {FESTIVIDADES.map((x) => (
                <motion.button key={x.id} whileTap={{ scale: 0.96 }} onClick={() => elegir(x.id)}
                  className={`relative rounded-2xl border-2 p-3 text-left transition ${t.activa === x.id ? "border-neutral-900 bg-neutral-50" : "border-neutral-200 hover:border-neutral-400"}`}>
                  <span className="text-2xl">{x.icono}</span>
                  <b className="mt-1 block text-[13.5px] leading-tight">{x.nombre}</b>
                  <small className="text-neutral-500">{x.cuando}</small>
                  {t.activa === x.id && <Check size={16} className="absolute right-2 top-2" />}
                </motion.button>
              ))}
            </div>
          </Card>

          {f && (
            <>
              <Card title={<>2. Animaciones de {f.icono} {f.nombre}</>} right={<small className="text-neutral-500">{t.efectos.length} encendidas</small>}>
                <div className="grid gap-2 sm:grid-cols-2">
                  {f.efectos.map((e) => {
                    const on = t.efectos.includes(e.id);
                    return (
                      <motion.button key={e.id} whileTap={{ scale: 0.97 }} onClick={() => toggle(e.id)}
                        className={`flex items-center gap-3 rounded-xl border-2 px-3 py-2.5 text-left text-[13.5px] font-semibold transition ${on ? "border-emerald-500 bg-emerald-50" : "border-neutral-200 text-neutral-500 hover:border-neutral-400"}`}>
                        <span className={`text-xl ${on ? "" : "opacity-50 grayscale"}`}>{e.icono}</span>
                        <span className="flex-1">{e.nombre}</span>
                        <span className={`grid size-5 place-items-center rounded-md border-2 ${on ? "border-emerald-600 bg-emerald-600 text-white" : "border-neutral-300"}`}>{on && <Check size={13} strokeWidth={3} />}</span>
                      </motion.button>
                    );
                  })}
                </div>
              </Card>

              <Card title="3. Detalles">
                <div className="grid gap-4">
                  {f.efectos.some((e) => e.tipo === "cinta") && (
                    <Field label="Mensaje de la cinta" hint="(vacío = el sugerido)">
                      <input className={inputCls} value={t.mensaje} maxLength={120} placeholder={f.mensaje} onChange={(e) => set({ mensaje: e.target.value })} />
                    </Field>
                  )}
                  <Field label="Cantidad de animación">
                    <Segmented id="int" value={t.intensidad} onChange={(v: Intensidad) => set({ intensidad: v })} options={[["suave", "Suave"], ["normal", "Normal"], ["mucha", "¡Mucha!"]]} />
                  </Field>
                  <Field label="Apagar sola después del día" hint="(opcional)">
                    <div className="flex items-center gap-2">
                      <input type="date" className={`${inputCls} max-w-[200px]`} value={t.hasta} onChange={(e) => set({ hasta: e.target.value })} />
                      {t.hasta && <button onClick={() => set({ hasta: "" })} className="text-[13px] text-neutral-500 underline">Quitar</button>}
                    </div>
                  </Field>
                  <p className="text-[12.5px] text-neutral-500">Las personas que tienen activado &quot;reducir movimiento&quot; en su celular ven la tienda sin animaciones que se muevan.</p>
                </div>
              </Card>
            </>
          )}
        </div>

        <div className="xl:sticky xl:top-4 xl:self-start">
          <Card title="Vista previa" right={
            <div className="flex items-center gap-2">
              <Segmented id="disp" value={disp} onChange={setDisp} options={[["movil", "📱 Celular"], ["pc", "💻 PC"]]} />
              <button onClick={() => setRecarga((n) => n + 1)} title="Recargar" className="grid size-9 place-items-center rounded-lg hover:bg-neutral-100"><RotateCw size={16} /></button>
            </div>}>
            <div ref={caja} className="w-full">
              <div className={`mx-auto overflow-hidden rounded-2xl border-[6px] border-neutral-900 bg-neutral-900 shadow-xl ${disp === "movil" ? "rounded-[28px]" : ""}`}
                style={{ width: W * esc + 12, height: H * esc + 12 }}>
                <iframe key={disp + recarga} ref={frame} src="/" title="Vista previa de la tienda" onLoad={enviar}
                  style={{ width: W, height: H, transform: `scale(${esc})`, transformOrigin: "0 0" }} className="block border-0 bg-white" />
              </div>
            </div>
            <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-neutral-500">
              {disp === "movil" ? <Smartphone size={14} /> : <Monitor size={14} />}
              Así la ve el cliente. {cambios ? <b className="text-amber-600">Aún no está publicada: toca &quot;Publicar en mi tienda&quot;.</b> : <span className="text-emerald-600">Esto es lo que está publicado.</span>}
              <a href="/" target="_blank" className="inline-flex items-center gap-1 underline">Abrir tienda <ExternalLink size={12} /></a>
            </p>
          </Card>
        </div>
      </div>
    </Page>
  );
}
