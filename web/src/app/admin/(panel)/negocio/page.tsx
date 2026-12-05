"use client";
import { AnimatePresence, motion } from "motion/react";
import type { ModoStock } from "@/lib/stockVisible";
import { Plus, Save, Trash2, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { api, useAdmin } from "@/components/admin/AdminData";
import { Btn, Card, Field, inputCls, Page, Switch } from "@/components/admin/ui";
import type { Beneficio, GuiaTalla } from "@/lib/types";
import { GUIA_TALLA_DEFAULT } from "@/lib/guiaTalla";
import { descripcionSeo, SEO_DEFAULT, slugCiudad, tituloSeo, type Seo } from "@/lib/seo";
import { Etiquetas } from "@/components/admin/Etiquetas";
import { ACCIONES, MASCOTA_DEFAULT, OPC_CADA, type AccionMascota, type Mascota } from "@/lib/mascota";
import { linkRed, REDES, type Redes } from "@/lib/redes";
import { IconoRed } from "@/components/catalog/RedesSociales";
import { DIAS, POLITICAS_DEFAULT, type Politicas } from "@/lib/politicas";

type Form = { nombre: string; eslogan: string; heroTitulo: string; whatsapp: string; whatsappVisible: string; instagram: string; redes: Redes; colorPrincipal: string; colorFondo: string; logoTam: number; beneficios: Beneficio[]; guiaTalla: GuiaTalla; mascota: Mascota; seo: Seo; politicas: Politicas; mostrarStock: ModoStock; envioGratisDesde: number };
const ICONOS = [["ruler", "📏 Regla"], ["camera", "📷 Cámara"], ["chat", "💬 Chat"], ["bag", "🛍️ Bolsa"], ["home", "🏠 Casa"]];

export default function Negocio() {
  const { A, save, reload, toast } = useAdmin();
  const [f, setF] = useState<Form | null>(null);
  const [drag, setDrag] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (A && !f) setF({ nombre: A.nombre, eslogan: A.eslogan, heroTitulo: A.heroTitulo, whatsapp: A.whatsapp, whatsappVisible: A.whatsappVisible, instagram: A.instagram, redes: A.redes || {}, colorPrincipal: A.colorPrincipal, colorFondo: A.colorFondo, logoTam: A.logoTam || 48, beneficios: A.beneficios, guiaTalla: { ...GUIA_TALLA_DEFAULT, ...A.guiaTalla }, mascota: { ...MASCOTA_DEFAULT, ...A.mascota }, seo: { ...SEO_DEFAULT, ...A.seo }, politicas: { ...POLITICAS_DEFAULT, ...A.politicas }, mostrarStock: A.mostrarStock || "siempre", envioGratisDesde: A.envioGratisDesde ?? 3 });
  }, [A, f]);
  if (!A || !f) return null;
  const set = (p: Partial<Form>) => setF({ ...f, ...p });

  const setS = (p: Partial<Seo>) => set({ seo: { ...f.seo, ...p } });
  const prev = { ...A, nombre: f.nombre, whatsappVisible: f.whatsappVisible, seo: f.seo };
  const setP = (p: Partial<Politicas>) => set({ politicas: { ...f.politicas, ...p } });
  const setM = (p: Partial<Mascota>) => set({ mascota: { ...f.mascota, ...p } });
  const subirMascota = async (fl?: File | null) => {
    if (!fl) return;
    const fd = new FormData(); fd.append("mascota", fl);
    try { const r = await api<{ imagen: string }>("/api/admin/mascota", fd); setM({ imagen: r.imagen }); await reload(); toast("Imagen de la mascota actualizada ✔"); } catch (e) { toast((e as Error).message, "err"); }
  };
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
            <span>PNG con fondo transparente se ve mejor. Los bordes vacíos se recortan solos.</span>
            {A.logo && <button onClick={async () => { await api("/api/admin/logo", undefined, "DELETE"); await reload(); }} className="font-semibold text-red-600">Quitar logo</button>}
          </div>

          {A.logo && (
            <div className="mt-4 grid gap-2">
              <div className="flex items-center justify-between text-sm"><b>Tamaño en la tienda</b><span className="font-semibold text-neutral-500">{f.logoTam}px</span></div>
              <input type="range" min={28} max={90} step={2} value={f.logoTam} onChange={(e) => set({ logoTam: +e.target.value })} className="w-full accent-emerald-600" />
              <div className="flex items-center justify-center rounded-xl border border-neutral-200 px-3 py-2.5" style={{ background: f.colorFondo }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={A.logo} alt="" style={{ height: f.logoTam }} className="max-w-full object-contain" />
              </div>
              <small className="text-neutral-500">Así se ve en la barra de arriba de tu tienda. Recuerda <b>Guardar cambios</b>.</small>
            </div>
          )}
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

      <Card title="🔎 Google (SEO)" className="mt-5">
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="grid content-start gap-3">
            <Field label="Ciudades donde vendes" hint="(Enter para agregar — salen en Google y cada una tiene su página)">
              <Etiquetas value={f.seo.ciudades} onChange={(v) => setS({ ciudades: v })} placeholder="Barranquilla, Soledad, Malambo…" />
            </Field>
            <Field label="Título en Google" hint={`(vacío = automático · ${(f.seo.titulo || tituloSeo(prev)).length}/60)`}>
              <input className={inputCls} value={f.seo.titulo} maxLength={70} placeholder={tituloSeo({ ...prev, seo: { ...f.seo, titulo: "" } })} onChange={(e) => setS({ titulo: e.target.value })} />
            </Field>
            <Field label="Descripción en Google" hint={`(vacío = automática · ${(f.seo.descripcion || descripcionSeo(prev)).length}/160)`}>
              <textarea rows={3} className={inputCls} value={f.seo.descripcion} maxLength={170} placeholder={descripcionSeo({ ...prev, seo: { ...f.seo, descripcion: "" } })} onChange={(e) => setS({ descripcion: e.target.value })} />
            </Field>
            <Field label="Palabras clave extra" hint="(opcional)">
              <Etiquetas value={f.seo.palabras} onChange={(v) => setS({ palabras: v })} placeholder="tenis baratos, tenis para mujer…" />
            </Field>
            <Field label="Verificación de Google Search Console" hint="(pega el código o la etiqueta meta que te da Google)">
              <input className={inputCls} value={f.seo.google} onChange={(e) => setS({ google: e.target.value })} placeholder="google-site-verification…" />
            </Field>
          </div>
          <div className="grid content-start gap-2">
            <b className="text-sm">Así te vería la gente en Google</b>
            <div className="rounded-2xl border border-neutral-200 bg-white p-4 font-[arial,sans-serif]">
              <div className="text-[12px] text-neutral-600">{typeof window !== "undefined" ? location.host : "tu-tienda.com"}</div>
              <div className="mt-0.5 line-clamp-1 text-[18px] leading-snug text-[#1a0dab]">{f.seo.titulo || tituloSeo(prev)}</div>
              <div className="mt-1 line-clamp-2 text-[13px] leading-snug text-[#4d5156]">{f.seo.descripcion || descripcionSeo(prev)}</div>
            </div>
            {f.seo.ciudades.length > 0 && <>
              <b className="mt-2 text-sm">Páginas por ciudad</b>
              <div className="flex flex-wrap gap-1.5">{f.seo.ciudades.map((c) => <a key={c} href={`/tenis/${slugCiudad(c)}`} target="_blank" rel="noopener" className="rounded-full border border-neutral-200 px-2.5 py-1 text-xs font-semibold hover:bg-neutral-50">/tenis/{slugCiudad(c)}</a>)}</div>
            </>}
            <p className="mt-2 text-xs leading-relaxed text-neutral-500">
              Para salir primero: 1) registra tu tienda en <b>Google Search Console</b> y envía <code>/sitemap.xml</code>; 2) crea tu <b>Perfil de Empresa en Google</b> (Maps) en tu ciudad con este link; 3) pon el link de la tienda en tu Instagram y TikTok; 4) pide reseñas en Google a tus clientes.
            </p>
          </div>
        </div>
      </Card>

      <Card title="🛒 Compra: stock y domicilio" className="mt-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Cantidad en stock que ve el cliente en cada talla">
            <select className={inputCls} value={f.mostrarStock} onChange={(e) => set({ mostrarStock: e.target.value as ModoStock })}>
              <option value="siempre">Siempre (“Quedan 6”, “¡Queda 1!”)</option>
              <option value="pocas">Solo cuando quedan pocas (3 o menos)</option>
              <option value="nunca">Nunca (solo disponible / agotado)</option>
            </select>
          </Field>
          <Field label="Domicilio GRATIS desde (pares o artículos)">
            <input type="number" min={0} max={50} className={inputCls} value={f.envioGratisDesde} onChange={(e) => set({ envioGratisDesde: +e.target.value })} />
            <small className="font-normal text-neutral-500">0 = sin domicilio gratis. Sale en la ficha del producto, en la bolsa (con barra de progreso) y en el mensaje del pedido.</small>
          </Field>
        </div>
      </Card>

      <Card title="📜 Políticas y condiciones" className="mt-5" right={<div className="flex items-center gap-3">
        {f.politicas.activo && <a href="/politicas" target="_blank" className="text-xs font-semibold underline">Ver página</a>}
        <Switch on={f.politicas.activo} onChange={(v) => setP({ activo: v })} label={f.politicas.activo ? "Visible" : "Oculta"} />
      </div>}>
        <p className="mb-3 text-[12.5px] text-neutral-500">Sale en <b>/politicas</b>, al final del inicio y debajo del botón de pedir. En los textos puedes usar <code>{"{dia}"}</code>, <code>{"{min}"}</code>, <code>{"{max}"}</code> y <code>{"{tienda}"}</code>.</p>
        <div className="grid gap-3 sm:grid-cols-4">
          <Field label="Día en que se realizan los pedidos">
            <select className={inputCls} value={f.politicas.diaPedidos} onChange={(e) => setP({ diaPedidos: +e.target.value })}>
              {DIAS.map((d, i) => <option key={d} value={i}>{d[0].toUpperCase() + d.slice(1)}</option>)}
            </select>
          </Field>
          <Field label="Entrega: desde (días hábiles)"><input type="number" min={1} max={30} className={inputCls} value={f.politicas.diasMin} onChange={(e) => setP({ diasMin: +e.target.value })} /></Field>
          <Field label="Hasta (días hábiles)"><input type="number" min={1} max={30} className={inputCls} value={f.politicas.diasMax} onChange={(e) => setP({ diasMax: +e.target.value })} /></Field>
          <Field label="Última actualización"><input className={inputCls} placeholder="ej. diciembre 2026" value={f.politicas.actualizado} onChange={(e) => setP({ actualizado: e.target.value })} /></Field>
        </div>
        <p className="mt-2 rounded-xl bg-emerald-50 px-3 py-2 text-[12.5px] text-emerald-800">Tus clientes verán: “Tu pedido se realiza el <b>{DIAS[f.politicas.diaPedidos]}</b> siguiente a su confirmación y llega en <b>{f.politicas.diasMin} a {f.politicas.diasMax} días hábiles</b>”.</p>
        <div className="mt-4 grid gap-2.5">
          {f.politicas.secciones.map((s, k) => {
            const setS2 = (p: Partial<typeof s>) => setP({ secciones: f.politicas.secciones.map((x, j) => (j === k ? { ...x, ...p } : x)) });
            return (
              <details key={s.id + k} className="rounded-xl border border-neutral-200 bg-white p-3">
                <summary className="cursor-pointer text-sm font-semibold">{s.icono} {s.titulo || "(sin título)"}</summary>
                <div className="mt-3 grid gap-2">
                  <div className="flex gap-2">
                    <input className={`${inputCls} !w-16 text-center`} value={s.icono} onChange={(e) => setS2({ icono: e.target.value })} aria-label="Ícono" />
                    <input className={inputCls} value={s.titulo} onChange={(e) => setS2({ titulo: e.target.value })} placeholder="Título" />
                    <button onClick={() => setP({ secciones: f.politicas.secciones.filter((_, j) => j !== k) })} aria-label="Quitar sección" className="rounded-xl px-2 text-red-600 hover:bg-red-50"><Trash2 size={16} /></button>
                  </div>
                  <textarea rows={6} className={inputCls} value={s.texto} onChange={(e) => setS2({ texto: e.target.value })} />
                </div>
              </details>
            );
          })}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Btn variant="ghost" onClick={() => setP({ secciones: [...f.politicas.secciones, { id: "s" + Date.now().toString(36), icono: "📄", titulo: "Nueva sección", texto: "" }] })}><Plus size={15} />Agregar sección</Btn>
          <Btn variant="ghost" onClick={() => { if (confirm("¿Volver a los textos originales de las políticas?")) setP({ secciones: POLITICAS_DEFAULT.secciones }); }}>Restaurar textos originales</Btn>
        </div>
      </Card>

      <Card title="🐻 Mascota de la tienda" className="mt-5" right={<Switch on={f.mascota.activo} onChange={(v) => setM({ activo: v })} label={f.mascota.activo ? "Encendida" : "Apagada"} />}>
        <div className={`grid gap-5 lg:grid-cols-[220px_1fr] ${f.mascota.activo ? "" : "opacity-60"}`}>
          <div className="grid content-start gap-2.5">
            <div className="grid place-items-center rounded-2xl bg-[repeating-conic-gradient(#eee_0_25%,#fff_0_50%)_0_0/16px_16px] p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <motion.img src={f.mascota.imagen} alt="" className="h-36 object-contain drop-shadow" animate={{ y: [0, -6, 0] }} transition={{ duration: 2.6, repeat: Infinity }} />
            </div>
            <label className="cursor-pointer rounded-xl border border-neutral-200 py-2 text-center text-sm font-semibold hover:bg-neutral-50">
              <Upload size={15} className="mr-1 inline" />Cambiar imagen
              <input type="file" accept="image/png,image/webp,image/jpeg" className="hidden" onChange={(e) => subirMascota(e.target.files?.[0])} />
            </label>
            {f.mascota.imagen !== MASCOTA_DEFAULT.imagen && <button className="text-xs font-semibold text-neutral-500 underline"
              onClick={async () => { try { await api("/api/admin/mascota", undefined, "DELETE"); setM({ imagen: MASCOTA_DEFAULT.imagen }); await reload(); toast("Volvió el oso original"); } catch (e) { toast((e as Error).message, "err"); } }}>Volver al oso original</button>}
            <span className="text-[11.5px] text-neutral-500">Usa PNG o WEBP con fondo transparente para que flote bonito.</span>
          </div>
          <div className="grid content-start gap-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Nombre" hint="sale en la burbuja"><input className={inputCls} value={f.mascota.nombre} maxLength={30} onChange={(e) => setM({ nombre: e.target.value })} /></Field>
              <Field label="Cada cuánto habla"><select className={inputCls} value={f.mascota.cada} onChange={(e) => setM({ cada: +e.target.value })}>{OPC_CADA.map((n) => <option key={n} value={n}>Cada {n} s</option>)}</select></Field>
              <Field label="Lado"><select className={inputCls} value={f.mascota.lado} onChange={(e) => setM({ lado: e.target.value as Mascota["lado"] })}><option value="izq">Abajo a la izquierda</option><option value="der">Abajo a la derecha</option></select></Field>
            </div>
            <div className="flex items-center justify-between">
              <b className="text-sm">Mensajes (se turnan)</b>
              <Btn variant="ghost" className="!py-1.5" disabled={f.mascota.mensajes.length >= 12} onClick={() => setM({ mensajes: [...f.mascota.mensajes, { texto: "", accion: "" }] })}><Plus size={15} />Agregar</Btn>
            </div>
            <span className="-mt-2 text-[11.5px] text-neutral-500">Puedes usar <code>{"{tienda}"}</code>, <code>{"{promos}"}</code> (cuántas hay en promo), <code>{"{descuento}"}</code> (el mayor %) y <code>{"{catalogo}"}</code>. Los de promos no salen si no hay promos.</span>
            <AnimatePresence initial={false}>
              {f.mascota.mensajes.map((x, k) => (
                <motion.div key={k} layout initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 30 }} className="grid gap-2 sm:grid-cols-[1fr_190px_40px]">
                  <input className={inputCls} value={x.texto} maxLength={160} placeholder="¡Hola! 👋 Bienvenido…" onChange={(e) => setM({ mensajes: f.mascota.mensajes.map((y, j) => (j === k ? { ...y, texto: e.target.value } : y)) })} />
                  <select className={inputCls} value={x.accion} onChange={(e) => setM({ mensajes: f.mascota.mensajes.map((y, j) => (j === k ? { ...y, accion: e.target.value as AccionMascota } : y)) })}>
                    {ACCIONES.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
                  </select>
                  <button aria-label="Quitar mensaje" onClick={() => setM({ mensajes: f.mascota.mensajes.filter((_, j) => j !== k) })} className="grid place-items-center rounded-xl border border-neutral-200 text-neutral-400 hover:text-red-600"><Trash2 size={16} /></button>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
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
