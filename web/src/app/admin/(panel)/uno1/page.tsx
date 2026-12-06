"use client";
import { AnimatePresence, motion } from "motion/react";
import { Check, ImagePlus, Loader2, Save, Trash2, Upload, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAdmin } from "@/components/admin/AdminData";
import { Btn, Card, inputCls, Page, Pill, Switch } from "@/components/admin/ui";
import { comprimir } from "@/lib/fotos";
import { norm } from "@/lib/format";
import { recortarFoto, type Caja } from "@/lib/recorteCaptura";

type ProductoUno1 = {
  id: string; nombre: string; marca: string; tallas: string[]; costo: number; domiProveedor: boolean;
  precio: number; precioAntes: number | null; domicilioGratis: boolean; imagenes: string[]; activo: boolean; creado: string;
};
type Borrador = {
  key: string; archivo: File; estado: "leyendo" | "listo" | "error" | "guardando";
  error?: string; foto?: Blob; fotoUrl?: string;
  nombre: string; marca: string; tallas: string; costo: number; domiProveedor: boolean;
  precio: number; domicilioGratis: boolean;
  /** si ya existe un producto con el mismo nombre: se le agrega esta foto */
  unirA?: string; unir: boolean;
};

const money = (n: number) => "$" + Math.round(n || 0).toLocaleString("es-CO");

/**
 * Lee la respuesta del servidor. Si no llega JSON (una página de error de tu servidor o del proxy),
 * explica qué pasó en vez de mostrar "Unexpected token <".
 */
async function respuesta<T = Record<string, unknown>>(r: Response): Promise<T> {
  const texto = await r.text();
  try {
    const j = JSON.parse(texto);
    if (!r.ok) throw new Error(j.error || `Error ${r.status}`);
    return j;
  } catch (e) {
    if (e instanceof SyntaxError) {
      const porEstado: Record<number, string> = {
        401: "Tu sesión se cerró: vuelve a entrar al panel.",
        404: "Tu servidor todavía no tiene esta función: actualízalo con la última versión.",
        413: "La captura es muy pesada para tu servidor (el proxy no la deja pasar). Sube el límite de tamaño (nginx: client_max_body_size 20m) o usa una captura más pequeña.",
        502: "Tu servidor (el proxy) cambió la respuesta por su propia página de error. Actualiza el servidor con la última versión e intenta de nuevo.",
        504: "El servidor tardó demasiado (la IA se demoró). Intenta de nuevo; si sigue, sube el tiempo de espera del proxy (nginx: proxy_read_timeout 120s).",
        524: "Cloudflare cortó la espera porque la IA tardó demasiado. Intenta de nuevo.",
      };
      throw new Error(porEstado[r.status] || `El servidor respondió con un error (${r.status}). Intenta de nuevo.`);
    }
    throw e;
  }
}

/** Captura liviana para enviarla a leer (menos de ~1 MB, que es lo que dejan pasar muchos proxies) */
async function capturaLiviana(f: File) {
  let c = await comprimir(f, 1400, 0.82);
  if (c.size > 900_000) c = await comprimir(f, 1100, 0.72);
  if (c.size > 900_000) c = await comprimir(f, 900, 0.65);
  return c;
}
const numero = (s: string) => Math.min(Number(s.replace(/\D/g, "")) || 0, 1e8);
const clave = (marca: string, nombre: string) => norm(`${marca} ${nombre}`).replace(/[^a-z0-9]+/g, " ").trim();

function Plata({ value, onChange, placeholder = "0", className = "" }: { value: number; onChange: (n: number) => void; placeholder?: string; className?: string }) {
  return (
    <div className={`relative ${className}`}>
      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">$</span>
      <input inputMode="numeric" value={value ? value.toLocaleString("es-CO") : ""} placeholder={placeholder}
        onChange={(e) => onChange(numero(e.target.value))} className={`${inputCls} py-2 pl-6`} />
    </div>
  );
}
function Ganancia({ costo, precio }: { costo: number; precio: number }) {
  if (!precio || !costo) return null;
  const g = precio - costo;
  return <span className={`text-[12px] font-semibold ${g > 0 ? "text-emerald-700" : "text-red-600"}`}>Ganancia {money(g)}</span>;
}

/** 1.1: productos subidos desde capturas del proveedor (solo el dueño) */
export default function Uno1Page() {
  const { toast } = useAdmin();
  const [lista, setLista] = useState<ProductoUno1[] | null>(null);
  const [activo, setActivo] = useState(true);
  const [borradores, setBorradores] = useState<Borrador[]>([]);
  const [arrastrando, setArrastrando] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const listaRef = useRef<ProductoUno1[]>([]);
  listaRef.current = lista || [];

  const cargar = useCallback(async () => {
    try {
      const j = await respuesta<{ productos: ProductoUno1[]; activo: boolean }>(await fetch("/api/admin/uno1"));
      setLista(j.productos); setActivo(j.activo);
    } catch (e) { toast((e as Error).message || "No se pudo cargar", "err"); setLista([]); }
  }, [toast]);
  useEffect(() => { cargar(); }, [cargar]);

  const cambiar = (key: string, patch: Partial<Borrador>) => setBorradores((l) => l.map((b) => (b.key === key ? { ...b, ...patch } : b)));

  /** Lee una captura: la IA saca los datos y aquí se recorta la foto */
  const leer = async (b: Borrador) => {
    try {
      const fd = new FormData();
      fd.append("captura", await capturaLiviana(b.archivo), "captura.webp");
      const r = await fetch("/api/admin/uno1/leer", { method: "POST", body: fd });
      const d = await respuesta<{ nombre: string; marca: string; tallas: string[]; costo: number; domiProveedor: boolean; foto: Caja | null }>(r);
      const { blob } = await recortarFoto(b.archivo, d.foto as Caja | null);
      const k = clave(d.marca, d.nombre);
      const igual = listaRef.current.find((p) => clave(p.marca, p.nombre) === k);
      setBorradores((l) => {
        const previo = !igual && l.find((x) => x.key !== b.key && x.estado === "listo" && clave(x.marca, x.nombre) === k && !x.unirA);
        return l.map((x) => (x.key === b.key ? {
          ...x, estado: "listo", foto: blob, fotoUrl: URL.createObjectURL(blob),
          nombre: d.nombre, marca: d.marca, tallas: (d.tallas as string[]).join(", "), costo: d.costo, domiProveedor: d.domiProveedor,
          domicilioGratis: d.domiProveedor, unirA: igual?.id, unir: !!igual,
          ...(previo ? { error: `Parece el mismo producto que otra captura (${d.nombre}).` } : {}),
        } : x));
      });
    } catch (e) {
      cambiar(b.key, { estado: "error", error: (e as Error).message });
    }
  };

  const agregar = async (files: FileList | File[]) => {
    const fotos = [...files].filter((f) => f.type.startsWith("image/")).slice(0, 30);
    if (!fotos.length) return;
    const nuevos: Borrador[] = fotos.map((f) => ({
      key: Math.random().toString(36).slice(2), archivo: f, estado: "leyendo", nombre: "", marca: "", tallas: "", costo: 0,
      domiProveedor: false, precio: 0, domicilioGratis: false, unir: false,
    }));
    setBorradores((l) => [...nuevos, ...l]);
    // de a 2 a la vez para no saturar
    const cola = [...nuevos];
    await Promise.all([0, 1].map(async () => { for (let b = cola.shift(); b; b = cola.shift()) await leer(b); }));
  };

  const publicar = async (b: Borrador) => {
    if (!b.foto) return;
    if (!b.unir && !b.nombre.trim()) { cambiar(b.key, { error: "Escribe el nombre" }); return; }
    cambiar(b.key, { estado: "guardando", error: undefined });
    const fd = new FormData();
    fd.append("foto", b.foto, "foto.webp");
    fd.append("datos", JSON.stringify(b.unir && b.unirA ? { id: b.unirA } : {
      nombre: b.nombre, marca: b.marca, tallas: b.tallas, costo: b.costo, domiProveedor: b.domiProveedor, precio: b.precio, domicilioGratis: b.domicilioGratis,
    }));
    let j: { producto: ProductoUno1 };
    try { j = await respuesta(await fetch("/api/admin/uno1", { method: "POST", body: fd })); }
    catch (e) { cambiar(b.key, { estado: "listo", error: (e as Error).message || "No se pudo guardar" }); return; }
    if (b.fotoUrl) URL.revokeObjectURL(b.fotoUrl);
    setBorradores((l) => l.filter((x) => x.key !== b.key));
    setLista((l) => {
      const sin = (l || []).filter((p) => p.id !== j.producto.id);
      return [j.producto, ...sin];
    });
    toast(b.unir ? "Foto agregada al producto ✔" : j.producto.precio ? "Producto publicado en 1.1 ✔" : "Guardado (ponle precio para que se vea en la tienda)");
  };
  const listos = borradores.filter((b) => b.estado === "listo");

  const filtro = async (v: boolean) => {
    setActivo(v);
    const r = await fetch("/api/admin/uno1", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ filtro: v }) });
    if (!r.ok) { setActivo(!v); toast("No se pudo cambiar", "err"); return; }
    toast(v ? "Filtro 1.1 prendido: los productos 1.1 se ven en la tienda" : "Filtro 1.1 apagado: los productos 1.1 no se ven en la tienda");
  };

  const conPrecio = (lista || []).filter((p) => p.activo && p.precio > 0).length;
  return (
    <Page title="1.1" sub="Sube capturas de tu proveedor: se leen solas (nombre, tallas, precio y si trae domicilio) y tú decides el precio en la tienda.">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Switch on={activo} onChange={filtro} label={activo ? "Filtro 1.1 prendido en la tienda" : "Filtro 1.1 apagado"} />
            <p className="mt-1.5 text-[12.5px] text-neutral-500">
              {activo
                ? <>Los clientes ven el filtro <b>1.1</b> y {conPrecio} producto{conPrecio === 1 ? "" : "s"} con precio.</>
                : <>Ningún producto 1.1 se ve en la tienda (quedan guardados aquí).</>}
              {" "}Tu precio de mayorista y lo del domicilio del proveedor <b>nunca</b> lo ve el cliente.
            </p>
          </div>
          <Pill tone={activo ? "green" : "gray"}>{(lista || []).length} productos 1.1</Pill>
        </div>
      </Card>

      {/* subir capturas */}
      <div onDragOver={(e) => { e.preventDefault(); setArrastrando(true); }} onDragLeave={() => setArrastrando(false)}
        onDrop={(e) => { e.preventDefault(); setArrastrando(false); agregar(e.dataTransfer.files); }}
        onClick={() => input.current?.click()}
        className={`mb-5 grid cursor-pointer place-items-center gap-2 rounded-2xl border-2 border-dashed p-8 text-center transition ${arrastrando ? "border-emerald-500 bg-emerald-50" : "border-neutral-300 bg-white hover:border-neutral-900"}`}>
        <Upload size={28} className="text-neutral-500" />
        <b className="text-[15px]">Sube o arrastra las capturas</b>
        <span className="text-[13px] text-neutral-500">Puedes subir varias a la vez (hasta 30). Cada captura se vuelve un producto.</span>
        <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => { if (e.target.files) agregar(e.target.files); e.target.value = ""; }} />
      </div>

      {borradores.length > 0 && (
        <Card title={<>Revisar y publicar <Pill>{borradores.length}</Pill></>}
          right={listos.length > 1 ? <Btn variant="green" onClick={() => listos.forEach(publicar)}><Check size={16} />Publicar todos ({listos.length})</Btn> : undefined}>
          <div className="grid gap-3">
            <AnimatePresence initial={false}>
              {borradores.map((b) => (
                <motion.div key={b.key} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 40 }}
                  className="grid gap-3 rounded-xl border border-neutral-200 p-3 sm:grid-cols-[120px_1fr]">
                  <div className="relative aspect-square overflow-hidden rounded-lg bg-neutral-100">
                    {b.fotoUrl
                      // eslint-disable-next-line @next/next/no-img-element
                      ? <img src={b.fotoUrl} alt="" className="size-full object-cover" />
                      : <div className="grid size-full place-items-center text-neutral-400">{b.estado === "error" ? <X /> : <Loader2 className="animate-spin" />}</div>}
                  </div>
                  {b.estado === "leyendo" ? (
                    <div className="grid content-center text-[13.5px] text-neutral-500"><b className="text-neutral-800">Leyendo la captura…</b>{b.archivo.name}</div>
                  ) : b.estado === "error" ? (
                    <div className="grid content-center gap-2 text-[13.5px]">
                      <span className="font-semibold text-red-600">{b.error}</span>
                      <div className="flex gap-2">
                        <Btn variant="ghost" onClick={() => { cambiar(b.key, { estado: "leyendo", error: undefined }); leer(b); }}>Reintentar</Btn>
                        <Btn variant="ghost" onClick={() => setBorradores((l) => l.filter((x) => x.key !== b.key))}>Quitar</Btn>
                      </div>
                    </div>
                  ) : (
                    <div className="grid gap-2">
                      {b.unirA && (
                        <label className="flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-[13px] text-amber-900">
                          <input type="checkbox" checked={b.unir} onChange={(e) => cambiar(b.key, { unir: e.target.checked })} />
                          Ya tienes este producto: <b>agregar esta foto</b> en vez de crear otro
                        </label>
                      )}
                      {!b.unir && <>
                        <div className="grid gap-2 sm:grid-cols-[1fr_2fr]">
                          <input className={`${inputCls} py-2`} value={b.marca} placeholder="Marca" onChange={(e) => cambiar(b.key, { marca: e.target.value })} />
                          <input className={`${inputCls} py-2`} value={b.nombre} placeholder="Nombre del producto" onChange={(e) => cambiar(b.key, { nombre: e.target.value })} />
                        </div>
                        <input className={`${inputCls} py-2`} value={b.tallas} placeholder="Tallas: 36, 37, 38…" onChange={(e) => cambiar(b.key, { tallas: e.target.value })} />
                        <div className="grid gap-2 sm:grid-cols-2">
                          <label className="grid gap-1 text-[12px] font-semibold text-neutral-600">Te cuesta (mayorista)
                            <Plata value={b.costo} onChange={(n) => cambiar(b.key, { costo: n })} />
                            <span className="font-normal">{b.domiProveedor ? "🛵 El proveedor incluye el domicilio" : "El proveedor no menciona domicilio incluido"}</span>
                          </label>
                          <label className="grid gap-1 text-[12px] font-semibold text-neutral-600">Precio en la tienda
                            <Plata value={b.precio} onChange={(n) => cambiar(b.key, { precio: n })} placeholder="Escribe tu precio" />
                            <Ganancia costo={b.costo} precio={b.precio} />
                          </label>
                        </div>
                        <Switch on={b.domicilioGratis} onChange={(v) => cambiar(b.key, { domicilioGratis: v })} label="Domicilio gratis para el cliente" />
                      </>}
                      {b.error && <span className="text-[12.5px] font-semibold text-amber-700">{b.error}</span>}
                      <div className="flex flex-wrap gap-2">
                        <Btn variant="green" disabled={b.estado === "guardando"} onClick={() => publicar(b)}>
                          {b.estado === "guardando" ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
                          {b.unir ? "Agregar foto" : b.precio ? "Publicar" : "Guardar sin precio"}
                        </Btn>
                        <Btn variant="ghost" onClick={() => setBorradores((l) => l.filter((x) => x.key !== b.key))}>Descartar</Btn>
                      </div>
                    </div>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </Card>
      )}

      <Card title="Tus productos 1.1">
        {!lista ? <Loader2 className="animate-spin text-neutral-400" />
          : !lista.length ? <p className="text-[13.5px] text-neutral-500">Todavía no hay productos 1.1. Sube tu primera captura arriba.</p>
          : <div className="grid gap-3">{lista.map((p) => <Fila key={p.id} p={p}
              onGuardado={(n) => setLista((l) => (l || []).map((x) => (x.id === n.id ? n : x)))}
              onBorrado={() => setLista((l) => (l || []).filter((x) => x.id !== p.id))} />)}</div>}
      </Card>
    </Page>
  );
}

/** Un producto 1.1 ya guardado: editar precio, tallas, domicilio, prender/apagar o borrar */
function Fila({ p, onGuardado, onBorrado }: { p: ProductoUno1; onGuardado: (p: ProductoUno1) => void; onBorrado: () => void }) {
  const { toast } = useAdmin();
  const [e, setE] = useState({ ...p, tallasTxt: p.tallas.join(", ") });
  const [busy, setBusy] = useState(false);
  const foto = useRef<HTMLInputElement>(null);
  useEffect(() => { setE({ ...p, tallasTxt: p.tallas.join(", ") }); }, [p]);
  const cambios = e.nombre !== p.nombre || e.marca !== p.marca || e.tallasTxt !== p.tallas.join(", ") || e.costo !== p.costo || e.precio !== p.precio
    || (e.precioAntes || 0) !== (p.precioAntes || 0) || e.domicilioGratis !== p.domicilioGratis || e.activo !== p.activo;

  const enviar = async (body: Record<string, unknown>) => {
    setBusy(true);
    try {
      const r = await fetch("/api/admin/uno1", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: p.id, ...body }) });
      const j = await respuesta<{ producto: ProductoUno1 }>(r);
      onGuardado(j.producto); return true;
    } catch (err) { toast((err as Error).message, "err"); return false; }
    finally { setBusy(false); }
  };
  const guardar = async () => {
    if (await enviar({ nombre: e.nombre, marca: e.marca, tallas: e.tallasTxt, costo: e.costo, precio: e.precio, precioAntes: e.precioAntes || 0,
      domicilioGratis: e.domicilioGratis, activo: e.activo })) toast("Guardado ✔");
  };
  const otraFoto = async (f: File) => {
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("foto", await comprimir(f, 1400, 0.88), "foto.webp");
      fd.append("datos", JSON.stringify({ id: p.id }));
      const r = await fetch("/api/admin/uno1", { method: "POST", body: fd });
      const j = await respuesta<{ producto: ProductoUno1 }>(r);
      onGuardado(j.producto); toast("Foto agregada ✔");
    } catch (err) { toast((err as Error).message, "err"); }
    finally { setBusy(false); }
  };
  const borrar = async () => {
    if (!confirm(`¿Borrar "${p.nombre}" de 1.1? Se borran también sus fotos.`)) return;
    const r = await fetch(`/api/admin/uno1?id=${p.id}`, { method: "DELETE" });
    if (r.ok) { onBorrado(); toast("Producto borrado"); } else toast("No se pudo borrar", "err");
  };

  return (
    <div className={`grid gap-3 rounded-xl border p-3 sm:grid-cols-[96px_1fr] ${p.activo ? "border-neutral-200" : "border-dashed border-neutral-300 opacity-70"}`}>
      <div className="grid content-start gap-1.5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={p.imagenes[0]} alt="" className="aspect-square w-full rounded-lg object-cover" />
        {p.imagenes.length > 1 && (
          <div className="flex flex-wrap gap-1">
            {p.imagenes.slice(1).map((u) => (
              <button key={u} title="Quitar esta foto" onClick={() => confirm("¿Quitar esta foto?") && enviar({ quitarFotos: [u] })} className="group relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={u} alt="" className="size-7 rounded object-cover" />
                <X size={12} className="absolute inset-0 m-auto hidden text-white drop-shadow group-hover:block" />
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="grid gap-2">
        <div className="grid gap-2 sm:grid-cols-[1fr_2fr]">
          <input className={`${inputCls} py-2`} value={e.marca} placeholder="Marca" onChange={(x) => setE({ ...e, marca: x.target.value })} />
          <input className={`${inputCls} py-2`} value={e.nombre} placeholder="Nombre" onChange={(x) => setE({ ...e, nombre: x.target.value })} />
        </div>
        <input className={`${inputCls} py-2`} value={e.tallasTxt} placeholder="Tallas" onChange={(x) => setE({ ...e, tallasTxt: x.target.value })} />
        <div className="grid gap-2 sm:grid-cols-3">
          <label className="grid gap-1 text-[12px] font-semibold text-neutral-600">Te cuesta<Plata value={e.costo} onChange={(n) => setE({ ...e, costo: n })} />
            {p.domiProveedor && <span className="font-normal">🛵 Proveedor incluye domicilio</span>}</label>
          <label className="grid gap-1 text-[12px] font-semibold text-neutral-600">Precio tienda<Plata value={e.precio} onChange={(n) => setE({ ...e, precio: n })} placeholder="Sin precio" />
            <Ganancia costo={e.costo} precio={e.precio} /></label>
          <label className="grid gap-1 text-[12px] font-semibold text-neutral-600">Antes (tachado)<Plata value={e.precioAntes || 0} onChange={(n) => setE({ ...e, precioAntes: n || null })} placeholder="Opcional" /></label>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Switch on={e.domicilioGratis} onChange={(v) => setE({ ...e, domicilioGratis: v })} label="Domicilio gratis" />
          <Switch on={e.activo} onChange={(v) => setE({ ...e, activo: v })} label={e.activo ? "Visible" : "Oculto"} />
          {!p.precio && <Pill tone="amber">Sin precio: no se ve en la tienda</Pill>}
        </div>
        <div className="flex flex-wrap gap-2">
          <Btn variant="green" disabled={!cambios || busy} onClick={guardar}><Save size={16} />{busy ? "Guardando…" : cambios ? "Guardar" : "Guardado"}</Btn>
          <Btn variant="ghost" disabled={busy} onClick={() => foto.current?.click()}><ImagePlus size={16} />Otra foto</Btn>
          <Btn variant="ghost" onClick={borrar} className="text-red-600"><Trash2 size={16} />Borrar</Btn>
          <input ref={foto} type="file" accept="image/*" hidden onChange={(x) => { const f = x.target.files?.[0]; if (f) otraFoto(f); x.target.value = ""; }} />
        </div>
      </div>
    </div>
  );
}
