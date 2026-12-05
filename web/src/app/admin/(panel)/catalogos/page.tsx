"use client";
import { AnimatePresence, motion } from "motion/react";
import { ExternalLink, GripVertical, Package, Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { api, useAdmin } from "@/components/admin/AdminData";
import { Etiquetas } from "@/components/admin/Etiquetas";
import { Btn, Card, Field, inputCls, Page, Pill, Segmented, Switch } from "@/components/admin/ui";
import { ConfirmDialog, Modal } from "@/components/ui/Modal";
import type { Catalogo, EstiloCatalogo } from "@/lib/types";

type Cat = Catalogo & { productos: number | null };
const ICONOS = ["👟", "👕", "🧥", "👖", "🧢", "👜", "⌚", "🕶️", "👗", "🩳", "🧦", "💍", "🎒", "🛍️"];
const CATEGORIAS_SUG = ["Camisetas", "Camisas", "Sacos", "Buzos", "Chaquetas", "Jeans", "Pantalones", "Pantalonetas", "Gorras", "Accesorios"];
const TALLAS_SUG = ["XS", "S", "M", "L", "XL", "XXL", "Única"];

export default function Catalogos() {
  const { toast, recargarYo, A } = useAdmin();
  const [lista, setLista] = useState<Cat[] | null>(null);
  const [edit, setEdit] = useState<Partial<Cat> | null>(null);
  const [borrar, setBorrar] = useState<Cat | null>(null);
  const [guardando, setGuardando] = useState(false);

  const cargar = useCallback(() => api<{ catalogos: Cat[] }>("/api/admin/catalogos").then((r) => setLista(r.catalogos)).catch((e) => toast(e.message, "err")), [toast]);
  useEffect(() => { cargar(); }, [cargar]);

  const patch = async (c: Partial<Cat> & { id: string }) => {
    try {
      const r = await api<{ catalogo: Cat }>("/api/admin/catalogos", c, "PATCH");
      setLista((l) => l && l.map((x) => (x.id === c.id ? r.catalogo : x)));
      recargarYo(); return true;
    } catch (e) { toast((e as Error).message, "err"); return false; }
  };
  const guardar = async () => {
    if (!edit) return;
    setGuardando(true);
    try {
      if (edit.id && lista?.some((x) => x.id === edit.id)) { if (await patch(edit as Cat)) { toast("Catálogo guardado ✔"); setEdit(null); } }
      else {
        const r = await api<{ catalogo: Cat }>("/api/admin/catalogos", edit);
        setLista((l) => [...(l || []), r.catalogo]); recargarYo(); setEdit(null);
        toast(`Catálogo ${r.catalogo.nombre} creado. Agrega productos y luego actívalo ✔`);
      }
    } catch (e) { toast((e as Error).message, "err"); }
    setGuardando(false);
  };
  const eliminar = async () => {
    if (!borrar) return;
    try { await api(`/api/admin/catalogos?id=${borrar.id}`, undefined, "DELETE"); setLista((l) => l && l.filter((x) => x.id !== borrar.id)); recargarYo(); toast("Catálogo eliminado"); }
    catch (e) { toast((e as Error).message, "err"); }
    setBorrar(null);
  };
  const mover = async (i: number, d: number) => {
    if (!lista) return;
    const l = [...lista]; const j = i + d; if (j < 0 || j >= l.length) return;
    [l[i], l[j]] = [l[j], l[i]];
    setLista(l);
    await Promise.all(l.map((c, k) => (c.orden !== k ? patch({ id: c.id, orden: k }) : null)));
  };
  const e = edit;
  const set = (p: Partial<Cat>) => setEdit((x) => ({ ...x, ...p }));
  const esNuevo = !!e && !lista?.some((x) => x.id === e.id);

  return (
    <Page title="Catálogos y WhatsApp" sub="Cada catálogo es una sección de tu tienda (Tenis, Ropa, Gorras…) con su propio WhatsApp de atención. Los apagados no se ven."
      actions={<Btn onClick={() => setEdit({ nombre: "", icono: "👕", estilo: "moda", categorias: [], tallas: ["S", "M", "L", "XL"], activo: false })}><Plus size={16} />Nuevo catálogo</Btn>}>
      {!lista && <p className="py-10 text-center text-neutral-500">Cargando…</p>}
      <div className="grid gap-3">
        <AnimatePresence initial={false}>
          {lista?.map((c, i) => (
            <motion.div key={c.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 40 }}
              className={`flex flex-wrap items-center gap-4 rounded-2xl border bg-white p-4 ${c.activo ? "border-neutral-200" : "border-dashed border-neutral-300 opacity-80"}`}>
              <div className="flex flex-col text-neutral-300">
                <button onClick={() => mover(i, -1)} disabled={!i} className="hover:text-neutral-900 disabled:opacity-0" aria-label="Subir">▲</button>
                <GripVertical size={14} />
                <button onClick={() => mover(i, 1)} disabled={i === lista.length - 1} className="hover:text-neutral-900 disabled:opacity-0" aria-label="Bajar">▼</button>
              </div>
              <span className="grid size-14 place-items-center rounded-2xl bg-neutral-100 text-3xl">{c.icono}</span>
              <div className="min-w-[180px] flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <b className="text-[17px]">{c.nombre}</b>
                  {c.tipo === "tenis" ? <Pill tone="blue">Escaneado</Pill> : <Pill>{c.productos} producto{c.productos === 1 ? "" : "s"}</Pill>}
                  {c.activo ? <Pill tone="green">Visible</Pill> : <Pill tone="amber">Oculto</Pill>}
                </div>
                <p className="mt-1 text-[13px] text-neutral-500">
                  WhatsApp: <b className="text-neutral-800">{c.whatsappVisible || c.whatsapp || `${A?.whatsappVisible || "el general"} (general)`}</b>
                  {" · "}Link: <span className="font-mono">{c.tipo === "tenis" ? "/" : `/c/${c.id}`}</span>
                </p>
              </div>
              <Switch on={c.activo} onChange={(v) => patch({ id: c.id, activo: v }).then((ok) => ok && toast(v ? `${c.nombre} ya se ve en la tienda` : `${c.nombre} quedó oculto`))} label={c.activo ? "Activo" : "Apagado"} />
              <div className="flex gap-1.5">
                {c.tipo === "manual" && <Link href={`/admin/c/${c.id}`} className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 px-3 py-2 text-sm font-semibold hover:bg-neutral-50"><Package size={15} />Productos</Link>}
                <a href={c.tipo === "tenis" ? "/" : `/c/${c.id}`} target="_blank" className="grid size-10 place-items-center rounded-xl border border-neutral-200 hover:bg-neutral-50" aria-label="Ver en la tienda"><ExternalLink size={15} /></a>
                <button onClick={() => setEdit(c)} className="grid size-10 place-items-center rounded-xl border border-neutral-200 hover:bg-neutral-50" aria-label="Editar"><Pencil size={15} /></button>
                {c.tipo === "manual" && <button onClick={() => setBorrar(c)} className="grid size-10 place-items-center rounded-xl border border-neutral-200 text-red-600 hover:bg-red-50" aria-label="Eliminar"><Trash2 size={15} /></button>}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      <Card className="mt-5"><p className="text-sm text-neutral-600">💡 Si dejas el WhatsApp vacío se usa el general de la tienda. Cada pedido llega al WhatsApp del catálogo donde se hizo, y cada catálogo tiene su propia bolsa. Para que alguien más administre un catálogo, créale un usuario en <Link href="/admin/usuarios" className="font-semibold underline">Usuarios</Link>.</p></Card>

      <Modal open={!!e} onClose={() => setEdit(null)} title={esNuevo ? "Nuevo catálogo" : `Editar ${e?.nombre || ""}`} wide>
        {e && (
          <div className="grid gap-3.5 text-neutral-900">
            <div className="grid grid-cols-[1fr_auto] gap-3">
              <Field label="Nombre" hint={esNuevo && e.nombre ? `link: /c/${e.nombre.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}` : undefined}>
                <input value={e.nombre || ""} onChange={(x) => set({ nombre: x.target.value })} placeholder="Ropa" className={inputCls} autoFocus />
              </Field>
              <Field label="Ícono">
                <select value={e.icono} onChange={(x) => set({ icono: x.target.value })} className={inputCls + " w-20 text-xl"}>{ICONOS.map((i) => <option key={i}>{i}</option>)}</select>
              </Field>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="WhatsApp de este catálogo" hint="(vacío = el general)"><input value={e.whatsapp || ""} onChange={(x) => set({ whatsapp: x.target.value })} inputMode="tel" placeholder="300 123 4567" className={inputCls} /></Field>
              <Field label="Cómo se muestra"><input value={e.whatsappVisible || ""} onChange={(x) => set({ whatsappVisible: x.target.value })} placeholder="300 123 4567" className={inputCls} /></Field>
            </div>
            {e.tipo !== "tenis" && <>
              <Field label="Título de la portada"><input value={e.titulo || ""} onChange={(x) => set({ titulo: x.target.value })} placeholder="Nueva colección" className={inputCls} /></Field>
              <Field label="Frase"><input value={e.eslogan || ""} onChange={(x) => set({ eslogan: x.target.value })} placeholder="Ropa urbana con envío a todo el país" className={inputCls} /></Field>
              <Field label="Estilo de la vista">
                <Segmented id="estilo" value={(e.estilo || "moda") as EstiloCatalogo} onChange={(v) => set({ estilo: v })} options={[["moda", "Moda (crema)"], ["urbano", "Urbano (oscuro)"], ["minimal", "Minimal (blanco)"]]} />
              </Field>
              <Field label="Categorías" hint="(Enter para agregar)"><Etiquetas value={e.categorias || []} onChange={(v) => set({ categorias: v })} placeholder="Sacos, Camisas, Gorras…" sugeridas={CATEGORIAS_SUG} /></Field>
              <Field label="Tallas que manejas"><Etiquetas value={e.tallas || []} onChange={(v) => set({ tallas: v })} placeholder="S, M, L, XL" sugeridas={TALLAS_SUG} /></Field>
            </>}
            <div className="flex items-center gap-4">
              <Field label="Color principal" hint="(opcional)">
                <div className="flex items-center gap-2">
                  <input type="color" value={e.color || "#111111"} onChange={(x) => set({ color: x.target.value })} className="h-10 w-14 cursor-pointer rounded-lg border border-neutral-200" />
                  {e.color && <button type="button" onClick={() => set({ color: "" })} className="text-xs text-neutral-500 underline">usar el de la tienda</button>}
                </div>
              </Field>
              <div className="ml-auto"><Switch on={!!e.activo} onChange={(v) => set({ activo: v })} label={e.activo ? "Visible en la tienda" : "Oculto"} /></div>
            </div>
            <Btn onClick={guardar} disabled={guardando || !e.nombre?.trim()} className="h-12">{esNuevo ? "Crear catálogo" : "Guardar cambios"}</Btn>
          </div>
        )}
      </Modal>
      <ConfirmDialog open={!!borrar} danger title={`¿Eliminar el catálogo ${borrar?.nombre}?`} text={`Se borran sus ${borrar?.productos || 0} productos y sus fotos. Los pedidos ya hechos se conservan. No se puede deshacer.`}
        confirmLabel="Sí, eliminar" onConfirm={eliminar} onCancel={() => setBorrar(null)} />
    </Page>
  );
}
