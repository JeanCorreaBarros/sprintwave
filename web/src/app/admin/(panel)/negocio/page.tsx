"use client";
import { AnimatePresence, motion } from "motion/react";
import { Plus, Save, Trash2, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { api, useAdmin } from "@/components/admin/AdminData";
import { Btn, Card, Field, inputCls, Page, Switch } from "@/components/admin/ui";
import type { Beneficio, GuiaTalla } from "@/lib/types";
import { GUIA_TALLA_DEFAULT } from "@/lib/guiaTalla";
import { linkRed, REDES, type Redes } from "@/lib/redes";
import { IconoRed } from "@/components/catalog/RedesSociales";

type Form = { nombre: string; eslogan: string; heroTitulo: string; whatsapp: string; whatsappVisible: string; instagram: string; redes: Redes; colorPrincipal: string; colorFondo: string; beneficios: Beneficio[]; guiaTalla: GuiaTalla };
const ICONOS = [["ruler", "📏 Regla"], ["camera", "📷 Cámara"], ["chat", "💬 Chat"], ["bag", "🛍️ Bolsa"], ["home", "🏠 Casa"]];

export default function Negocio() {
  const { A, save, reload, toast } = useAdmin();
  const [f, setF] = useState<Form | null>(null);
  const [drag, setDrag] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (A && !f) setF({ nombre: A.nombre, eslogan: A.eslogan, heroTitulo: A.heroTitulo, whatsapp: A.whatsapp, whatsappVisible: A.whatsappVisible, instagram: A.instagram, redes: A.redes || {}, colorPrincipal: A.colorPrincipal, colorFondo: A.colorFondo, beneficios: A.beneficios, guiaTalla: { ...GUIA_TALLA_DEFAULT, ...A.guiaTalla } });
  }, [A, f]);
  if (!A || !f) return null;
  const set = (p: Partial<Form>) => setF({ ...f, ...p });

  const upload = async (fl?: File | null) => {
    if (!fl) return;
    const fd = new FormData(); fd.append("logo", fl);
    try { await api("/api/admin/logo", fd); await reload(); toast("Logo actualizado ✔"); } catch (e) { toast((e as Error).message, "err"); }
  };

  return (
    <Page title="Mi negocio" sub="Así se ve tu marca en el catálogo y en las imágenes para redes."
      actions={<Btn variant="green" onClick={async () => { await save({ ...f, beneficios: f.beneficios.filter((b) => b.titulo) }); toast("Guardado ✔"); }}><Save size={16} />Guardar cambios</Btn>}>
      <div className="grid gap-5 lg:grid-cols-[1fr_1.4fr]">
        <Card title="Logo">
          <motion.div onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); upload(e.dataTransfer.files[0]); }}
            onClick={() => file.current?.click()} animate={{ scale: drag ? 1.03 : 1, borderColor: drag ? "#059669" : "#e5e5e5" }}
            className="grid h-44 cursor-pointer place-items-center rounded-2xl border-2 border-dashed bg-neutral-50 p-4 text-center">
            <AnimatePresence mode="wait">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {A.logo ? <motion.img key={A.logo} src={A.logo} alt="logo" initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="max-h-full max-w-full object-contain" />
                : <motion.div key="none" className="text-sm text-neutral-500"><Upload className="mx-auto mb-2" />Arrastra tu logo aquí<br />o haz clic para elegirlo</motion.div>}
            </AnimatePresence>
          </motion.div>
          <input ref={file} type="file" hidden accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={(e) => upload(e.target.files?.[0])} />
          <div className="mt-3 flex items-center justify-between text-xs text-neutral-500">
            <span>PNG con fondo transparente se ve mejor.</span>
            {A.logo && <button onClick={async () => { await api("/api/admin/logo", undefined, "DELETE"); await reload(); }} className="font-semibold text-red-600">Quitar logo</button>}
          </div>
        </Card>

        <Card title="Datos">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nombre del negocio"><input className={inputCls} value={f.nombre} onChange={(e) => set({ nombre: e.target.value })} /></Field>
            <Field label="Eslogan"><input className={inputCls} value={f.eslogan} onChange={(e) => set({ eslogan: e.target.value })} /></Field>
            <Field label="WhatsApp" hint="aquí llegan los pedidos"><input className={inputCls} value={f.whatsapp} onChange={(e) => set({ whatsapp: e.target.value })} placeholder="573017940950" /></Field>
            <Field label="WhatsApp visible" hint="en imágenes"><input className={inputCls} value={f.whatsappVisible} onChange={(e) => set({ whatsappVisible: e.target.value })} /></Field>
            <Field label="Título de portada" hint="Enter = salto de línea"><textarea rows={2} className={inputCls} value={f.heroTitulo} onChange={(e) => set({ heroTitulo: e.target.value })} /></Field>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-5">
            {([["colorPrincipal", "Color principal"], ["colorFondo", "Color de fondo"]] as const).map(([k, l]) => (
              <label key={k} className="flex items-center gap-2 text-sm font-semibold">
                <input type="color" value={f[k]} onChange={(e) => set({ [k]: e.target.value })} className="h-9 w-11 cursor-pointer rounded-lg border border-neutral-200 p-0.5" />{l}
              </label>
            ))}
            <button onClick={() => set({ colorPrincipal: "#111111", colorFondo: "#f3f0ea" })} className="text-sm font-semibold underline">Restaurar</button>
            <div className="ml-auto flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold" style={{ background: f.colorFondo, color: f.colorPrincipal }}>
              Vista previa <span className="rounded-lg px-2 py-1 text-white" style={{ background: f.colorPrincipal }}>Botón</span>
            </div>
          </div>
        </Card>
      </div>

      <Card title="Beneficios en el inicio" right={<Btn variant="ghost" onClick={() => set({ beneficios: [...f.beneficios, { icono: "chat", titulo: "", texto: "" }] })}><Plus size={15} />Agregar</Btn>}>
        <div className="grid gap-2">
          <AnimatePresence initial={false}>
            {f.beneficios.map((b, i) => (
              <motion.div key={i} layout initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 30 }} className="grid gap-2 sm:grid-cols-[140px_1fr_2fr_40px]">
                <select className={inputCls} value={b.icono} onChange={(e) => set({ beneficios: f.beneficios.map((x, k) => (k === i ? { ...x, icono: e.target.value } : x)) })}>
                  {ICONOS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
                <input className={inputCls} placeholder="Título" value={b.titulo} onChange={(e) => set({ beneficios: f.beneficios.map((x, k) => (k === i ? { ...x, titulo: e.target.value } : x)) })} />
                <input className={inputCls} placeholder="Texto" value={b.texto} onChange={(e) => set({ beneficios: f.beneficios.map((x, k) => (k === i ? { ...x, texto: e.target.value } : x)) })} />
                <button aria-label="Quitar" onClick={() => set({ beneficios: f.beneficios.filter((_, k) => k !== i) })} className="grid place-items-center rounded-xl border border-neutral-200 text-neutral-400 hover:text-red-600"><Trash2 size={16} /></button>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </Card>

      <Card title="📲 Redes sociales" className="mt-5" right={<span className="text-xs text-neutral-500">Salen en “Síguenos” al final del inicio. Deja vacío lo que no uses.</span>}>
        <div className="grid gap-3 sm:grid-cols-2">
          {REDES.map((r) => {
            const v = r.id === "instagram" ? f.instagram : f.redes[r.id] || "";
            const ok = !v.trim() || !!linkRed(r.id, v);
            return (
              <label key={r.id} className="grid grid-cols-[40px_1fr] items-center gap-2.5">
                <span className="grid size-10 place-items-center rounded-full text-white" style={{ background: r.color }}><IconoRed id={r.id} size={19} /></span>
                <span className="grid gap-0.5">
                  <span className="text-xs font-semibold text-neutral-600">{r.nombre}</span>
                  <input className={`${inputCls} ${ok ? "" : "!border-red-400"}`} value={v} placeholder={`${r.id === "web" ? "" : "@"}${r.ejemplo} o el link`}
                    onChange={(e) => r.id === "instagram" ? set({ instagram: e.target.value }) : set({ redes: { ...f.redes, [r.id]: e.target.value } })} />
                  {!ok && <span className="text-[11px] text-red-600">Revisa el usuario o pega el link completo</span>}
                </span>
              </label>
            );
          })}
        </div>
      </Card>

      <Card title="📏 Ayuda para elegir la talla (tenis)" className="mt-5">
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="grid content-start gap-3">
            <Switch on={f.guiaTalla.banner} onChange={(v) => set({ guiaTalla: { ...f.guiaTalla, banner: v } })} label="Banner “¿No sabes tu talla?” en el inicio" />
            {f.guiaTalla.banner && <>
              <Field label="Título del banner"><input className={inputCls} value={f.guiaTalla.bannerTitulo} maxLength={50} onChange={(e) => set({ guiaTalla: { ...f.guiaTalla, bannerTitulo: e.target.value } })} /></Field>
              <Field label="Texto del banner"><input className={inputCls} value={f.guiaTalla.bannerTexto} maxLength={140} onChange={(e) => set({ guiaTalla: { ...f.guiaTalla, bannerTexto: e.target.value } })} /></Field>
            </>}
            <div className="mt-2"><Switch on={f.guiaTalla.alerta} onChange={(v) => set({ guiaTalla: { ...f.guiaTalla, alerta: v } })} label="Preguntar “¿Seguro de tu talla?” antes de enviar el pedido" /></div>
            {f.guiaTalla.alerta && <Field label="Texto de la alerta"><textarea rows={2} className={inputCls} value={f.guiaTalla.alertaTexto} maxLength={160} onChange={(e) => set({ guiaTalla: { ...f.guiaTalla, alertaTexto: e.target.value } })} /></Field>}
          </div>
          <div className="grid content-start gap-2">
            <b className="text-sm">Pasos de la animación</b>
            <span className="-mt-1 text-xs text-neutral-500">Se muestran en la guía de tallas mientras se anima cada paso.</span>
            {f.guiaTalla.pasos.map((x, i) => (
              <label key={i} className="flex items-center gap-2"><span className="grid size-7 flex-none place-items-center rounded-full bg-neutral-900 text-xs font-bold text-white">{i + 1}</span>
                <input className={inputCls} value={x} maxLength={90} onChange={(e) => set({ guiaTalla: { ...f.guiaTalla, pasos: f.guiaTalla.pasos.map((y, k) => (k === i ? e.target.value : y)) } })} /></label>
            ))}
            <button onClick={() => set({ guiaTalla: { ...f.guiaTalla, pasos: GUIA_TALLA_DEFAULT.pasos } })} className="justify-self-start text-xs font-semibold text-neutral-500 underline">Restaurar pasos originales</button>
          </div>
        </div>
      </Card>
    </Page>
  );
}
