"use client";
import { AnimatePresence, motion } from "motion/react";
import { Copy, Download, Loader2, Search, Sparkles, Trash2, Wand2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { api, useAdmin } from "@/components/admin/AdminData";
import { Btn, Card, Field, inputCls, Page, Pill, Segmented } from "@/components/admin/ui";
import { ESTILOS } from "@/lib/estilos";
import { money } from "@/lib/format";
import { aplicarPrecios } from "@/lib/pricing";
import { downloadCanvas, drawPromo, type Formato } from "@/lib/promoCanvas";
import type { ProductoPrivado } from "@/lib/types";

type AiItem = { name: string; url: string; estilo?: string; formato?: string; fecha?: string };
const TITULARES = ["", "Nuevo ingreso", "Últimas unidades", "Promo de la semana", "Más vendido", "Edición limitada"];

export default function Promos() {
  const { A, productos, toast } = useAdmin();
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<ProductoPrivado | null>(null);
  const [foto, setFoto] = useState(0);
  const [estilo, setEstilo] = useState("estudio");
  const [extra, setExtra] = useState("");
  const [fmt, setFmt] = useState<Formato>("story");
  const [calidad, setCalidad] = useState<"low" | "medium" | "high">("medium");
  const [busy, setBusy] = useState(false);
  const [items, setItems] = useState<AiItem[]>([]);
  const [fondo, setFondo] = useState<string | null>(null);
  const [titular, setTitular] = useState("");
  const [tema, setTema] = useState<"light" | "dark">("light");
  const [caption, setCaption] = useState("");
  const [capBusy, setCapBusy] = useState(false);
  const [red, setRed] = useState<"instagram" | "whatsapp">("instagram");
  const cv = useRef<HTMLCanvasElement>(null);

  const list = useMemo(() => {
    const w = q.toLowerCase().split(/\s+/).filter(Boolean);
    return productos.filter((p) => p.disponible && w.every((x) => (p.nombre + " " + p.marca).toLowerCase().includes(x))).slice(0, 30);
  }, [q, productos]);
  const pv = useMemo(() => (sel && A ? aplicarPrecios(sel, A) : null), [sel, A]);

  useEffect(() => {
    if (!sel) return;
    setFoto(0); setFondo(null); setCaption("");
    api<{ items: AiItem[] }>(`/api/admin/ai/list?productId=${encodeURIComponent(sel.id)}`).then((r) => setItems(r.items)).catch(() => setItems([]));
  }, [sel]);
  useEffect(() => {
    if (!pv || !A || !cv.current) return;
    drawPromo(cv.current, pv, A, { formato: fmt, tema, fondoIA: fondo || undefined, titular });
  }, [pv, A, fmt, tema, fondo, titular]);
  if (!A) return null;

  const generar = async () => {
    if (!sel) return;
    setBusy(true);
    try {
      const r = await api<{ url: string; name: string }>("/api/admin/ai/image", { productId: sel.id, estilo, extra, formato: fmt, calidad, foto });
      const it = { name: r.name, url: r.url, estilo, formato: fmt, fecha: new Date().toISOString() };
      setItems((x) => [it, ...x]); setFondo(r.url);
      toast("¡Imagen generada! ✨");
    } catch (e) { toast((e as Error).message, "err"); }
    setBusy(false);
  };
  const genCaption = async () => {
    if (!sel) return;
    setCapBusy(true);
    try { setCaption((await api<{ texto: string }>("/api/admin/ai/caption", { productId: sel.id, red })).texto); } catch (e) { toast((e as Error).message, "err"); }
    setCapBusy(false);
  };

  return (
    <Page title="Estudio de promos con IA" sub="Convierte la foto real del tenis en una imagen publicitaria y agrégale precio, tallas y tu WhatsApp."
      actions={A.openaiConfigurada ? <Pill tone="green">OpenAI conectada</Pill> : <Link href="/admin/ajustes"><Pill tone="red">Configura tu llave de OpenAI →</Pill></Link>}>
      <div className="grid gap-5 xl:grid-cols-[320px_1fr_380px]">
        {/* 1. Producto */}
        <Card title="1 · Elige el producto">
          <label className="mb-2 flex items-center gap-2 rounded-xl border border-neutral-200 px-3"><Search size={16} className="text-neutral-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar…" className="h-10 flex-1 outline-none" /></label>
          <div className="grid max-h-[62vh] gap-1 overflow-auto pr-1">
            {list.map((p) => (
              <button key={p.id} onClick={() => setSel(p)} className={`flex items-center gap-2.5 rounded-xl p-1.5 text-left transition ${sel?.id === p.id ? "bg-neutral-900 text-white" : "hover:bg-neutral-100"}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.imagenes[0]} alt="" className="size-11 rounded-lg object-cover" />
                <span className="min-w-0 flex-1"><b className="block truncate text-[13px]">{p.nombre}</b><small className="opacity-60">{p.marca}</small></span>
              </button>
            ))}
          </div>
        </Card>

        {/* 2. Generar */}
        <div>
          {!sel ? (
            <Card><div className="grid h-80 place-items-center text-center text-neutral-500"><div><Wand2 className="mx-auto mb-3" size={36} />Elige un producto para empezar</div></div></Card>
          ) : (
            <>
              <Card title="2 · Escena con IA">
                <Field label="Foto de base">
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {sel.imagenes.map((src, i) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img key={src} src={src} alt="" onClick={() => setFoto(i)} className={`size-16 shrink-0 cursor-pointer rounded-xl object-cover transition ${foto === i ? "ring-2 ring-neutral-900 ring-offset-2" : "opacity-60 hover:opacity-100"}`} />
                    ))}
                  </div>
                </Field>
                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {Object.entries(ESTILOS).map(([k, e]) => (
                    <motion.button key={k} whileTap={{ scale: 0.95 }} onClick={() => setEstilo(k)}
                      className={`relative rounded-xl border px-2 py-2.5 text-[12.5px] font-semibold ${estilo === k ? "border-neutral-900 text-white" : "border-neutral-200"}`}>
                      {estilo === k && <motion.span layoutId="estilo" className="absolute inset-0 rounded-xl bg-neutral-900" />}
                      <span className="relative">{e.nombre}</span>
                    </motion.button>
                  ))}
                </div>
                <div className="mt-4"><Field label="Indicación extra" hint="opcional"><input className={inputCls} value={extra} onChange={(e) => setExtra(e.target.value)} placeholder="Ej: fondo con colores de navidad" /></Field></div>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <Segmented id="fmt" value={fmt} onChange={setFmt} options={[["story", "Historia"], ["post", "Post"], ["square", "Cuadrado"]]} />
                  <Segmented id="cal" value={calidad} onChange={setCalidad} options={[["low", "Rápida"], ["medium", "Media"], ["high", "Alta"]]} />
                  <Btn className="ml-auto" disabled={busy || !A.openaiConfigurada} onClick={generar}>
                    {busy ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}{busy ? "Generando… (30–90 s)" : "Generar con IA"}
                  </Btn>
                </div>
              </Card>

              {items.length > 0 && (
                <Card title="Imágenes generadas" right={<button onClick={() => setFondo(null)} className={`text-xs font-semibold ${!fondo ? "underline" : ""}`}>Usar foto original</button>}>
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    <AnimatePresence initial={false}>
                      {busy && <motion.div key="loading" initial={{ opacity: 0, width: 0 }} animate={{ opacity: 1, width: 80 }} className="h-28 shrink-0 animate-pulse rounded-xl bg-gradient-to-br from-neutral-200 to-neutral-100" />}
                      {items.map((it) => (
                        <motion.div key={it.name} layout initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} className="group relative shrink-0">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={it.url} alt="" onClick={() => setFondo(it.url)} className={`h-28 cursor-pointer rounded-xl object-cover transition ${fondo === it.url ? "ring-2 ring-neutral-900 ring-offset-2" : ""}`} />
                          <button aria-label="Borrar" onClick={async () => { await api(`/api/admin/ai/list?name=${it.name}`, undefined, "DELETE"); setItems((x) => x.filter((y) => y.name !== it.name)); if (fondo === it.url) setFondo(null); }}
                            className="absolute right-1 top-1 hidden rounded-full bg-black/60 p-1 text-white group-hover:block"><Trash2 size={12} /></button>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>
                </Card>
              )}

              <Card title="✍️ Texto para publicar (IA)" right={<Segmented id="red" value={red} onChange={setRed} options={[["instagram", "Instagram"], ["whatsapp", "Estado WA"]]} />}>
                <AnimatePresence mode="wait">
                  {caption ? (
                    <motion.pre key="c" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="whitespace-pre-wrap rounded-xl bg-neutral-50 p-3 font-sans text-sm">{caption}</motion.pre>
                  ) : <p key="e" className="text-sm text-neutral-500">Genera un texto de venta con el precio de tu catálogo ({pv ? money(pv.precio) : ""}) y las tallas disponibles.</p>}
                </AnimatePresence>
                <div className="mt-3 flex gap-2">
                  <Btn variant="ghost" disabled={capBusy || !A.openaiConfigurada} onClick={genCaption}>{capBusy ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}{caption ? "Otro texto" : "Generar texto"}</Btn>
                  {caption && <Btn variant="ghost" onClick={() => navigator.clipboard.writeText(caption).then(() => toast("Texto copiado ✔"))}><Copy size={16} />Copiar</Btn>}
                </div>
              </Card>
            </>
          )}
        </div>

        {/* 3. Resultado */}
        {sel && (
          <Card title="3 · Resultado final">
            <div className="relative grid place-items-center rounded-2xl bg-neutral-100 p-3">
              <canvas ref={cv} className="max-h-[56vh] max-w-full rounded-lg shadow-xl" />
              <AnimatePresence>
                {busy && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-3 grid place-items-center rounded-lg bg-black/50 text-white backdrop-blur-sm">
                    <div className="text-center"><motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 2, ease: "linear" }}><Sparkles size={34} className="mx-auto" /></motion.div>
                      <p className="mt-2 text-sm font-semibold">La IA está creando tu escena…</p></div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <div className="mt-3 grid gap-3">
              <Field label="Titular"><select className={inputCls} value={titular} onChange={(e) => setTitular(e.target.value)}>{TITULARES.map((t) => <option key={t} value={t}>{t || "Sin titular"}</option>)}</select></Field>
              {!fondo && <Segmented id="tema" value={tema} onChange={setTema} options={[["light", "Claro"], ["dark", "Oscuro"]]} />}
              <Btn onClick={() => cv.current && downloadCanvas(cv.current, `${sel.id}-${fmt}${fondo ? "-ia" : ""}.jpg`)}><Download size={16} />Descargar imagen</Btn>
              <p className="text-xs text-neutral-500">Precio y tallas salen de tu catálogo ({pv ? money(pv.precio) : ""}), nunca los inventa la IA.</p>
            </div>
          </Card>
        )}
      </div>
    </Page>
  );
}
