"use client";
import { AnimatePresence, motion } from "motion/react";
import { Eye, EyeOff, KeyRound, Pencil, Plus, RefreshCw, Trash2, UserRound } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { api, useAdmin } from "@/components/admin/AdminData";
import { Btn, Card, Field, inputCls, Page, Pill, Switch } from "@/components/admin/ui";
import { ConfirmDialog, Modal } from "@/components/ui/Modal";

type U = { id: string; usuario: string; nombre: string; catalogos: string[]; activo: boolean; creado: string };
type Form = Partial<U> & { password?: string };

/** Contraseña aleatoria fácil de dictar (sin 0/O ni 1/l) */
function generarClave() {
  const a = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from(crypto.getRandomValues(new Uint32Array(12)), (n) => a[n % a.length]).join("");
}

export default function Usuarios() {
  const { yo, toast } = useAdmin();
  const cats = yo?.catalogos || [];
  const [lista, setLista] = useState<U[] | null>(null);
  const [f, setF] = useState<Form | null>(null);
  const [ver, setVer] = useState(false);
  const [borrar, setBorrar] = useState<U | null>(null);
  const [guardando, setGuardando] = useState(false);
  const cargar = useCallback(() => api<{ usuarios: U[] }>("/api/admin/usuarios").then((r) => setLista(r.usuarios)).catch((e) => toast(e.message, "err")), [toast]);
  useEffect(() => { cargar(); }, [cargar]);

  const nuevo = !!f && !f.id;
  const guardar = async () => {
    if (!f) return;
    setGuardando(true);
    try {
      const r = await api<{ usuario: U }>("/api/admin/usuarios", f, nuevo ? "POST" : "PATCH");
      setLista((l) => (nuevo ? [...(l || []), r.usuario] : (l || []).map((x) => (x.id === r.usuario.id ? r.usuario : x))));
      toast(nuevo ? `Usuario ${r.usuario.usuario} creado ✔ Pásale su usuario y contraseña` : "Usuario actualizado ✔");
      setF(null);
    } catch (e) { toast((e as Error).message, "err"); }
    setGuardando(false);
  };
  const cambiar = async (u: U, p: Partial<U>) => {
    try { const r = await api<{ usuario: U }>("/api/admin/usuarios", { id: u.id, ...p }, "PATCH"); setLista((l) => l && l.map((x) => (x.id === u.id ? r.usuario : x))); }
    catch (e) { toast((e as Error).message, "err"); }
  };
  const eliminar = async () => {
    if (!borrar) return;
    await api(`/api/admin/usuarios?id=${borrar.id}`, undefined, "DELETE").catch(() => {});
    setLista((l) => l && l.filter((x) => x.id !== borrar.id)); setBorrar(null); toast("Usuario eliminado");
  };
  const nombreCat = (id: string) => { const c = cats.find((x) => x.id === id); return c ? `${c.icono} ${c.nombre}` : id; };

  return (
    <Page title="Usuarios del panel" sub="Crea usuarios para que otras personas administren solo su catálogo (por ejemplo, alguien que sube la ropa). Tú, como master, ves todo."
      actions={<Btn onClick={() => { setVer(true); setF({ usuario: "", nombre: "", catalogos: [], password: generarClave() }); }}><Plus size={16} />Nuevo usuario</Btn>}>
      <Card>
        <div className="flex items-center gap-3 rounded-xl bg-neutral-50 p-3">
          <span className="grid size-10 place-items-center rounded-full bg-neutral-900 text-white"><KeyRound size={18} /></span>
          <p className="text-sm"><b>{yo?.usuario}</b> · Master <span className="text-neutral-500">— acceso total. Su contraseña está en las variables del servidor (ADMIN_PASSWORD).</span></p>
        </div>
      </Card>
      {lista && !lista.length && <p className="py-8 text-center text-sm text-neutral-500">Aún no has creado usuarios.</p>}
      <div className="grid gap-2.5">
        <AnimatePresence initial={false}>
          {lista?.map((u) => (
            <motion.div key={u.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 40 }}
              className={`flex flex-wrap items-center gap-3 rounded-2xl border border-neutral-200 bg-white p-4 ${u.activo ? "" : "opacity-60"}`}>
              <span className="grid size-11 place-items-center rounded-full bg-neutral-100"><UserRound size={20} /></span>
              <div className="min-w-[160px] flex-1">
                <b>{u.nombre}</b> <span className="font-mono text-sm text-neutral-500">@{u.usuario}</span>
                <div className="mt-1 flex flex-wrap gap-1">{u.catalogos.map((c) => <Pill key={c}>{nombreCat(c)}</Pill>)}</div>
              </div>
              <Switch on={u.activo} onChange={(v) => cambiar(u, { activo: v })} label={u.activo ? "Activo" : "Bloqueado"} />
              <button onClick={() => { setVer(false); setF({ ...u, password: "" }); }} className="grid size-10 place-items-center rounded-xl border border-neutral-200 hover:bg-neutral-50" aria-label="Editar"><Pencil size={15} /></button>
              <button onClick={() => setBorrar(u)} className="grid size-10 place-items-center rounded-xl border border-neutral-200 text-red-600 hover:bg-red-50" aria-label="Eliminar"><Trash2 size={15} /></button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <Modal open={!!f} onClose={() => setF(null)} title={nuevo ? "Nuevo usuario" : `Editar @${f?.usuario}`} wide>
        {f && (
          <div className="grid gap-3.5 text-neutral-900">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Usuario" hint="(para entrar)">
                <input value={f.usuario || ""} disabled={!nuevo} onChange={(e) => setF({ ...f, usuario: e.target.value.toLowerCase().replace(/\s/g, "") })} placeholder="ropa.laura" className={inputCls} autoCapitalize="none" />
              </Field>
              <Field label="Nombre"><input value={f.nombre || ""} onChange={(e) => setF({ ...f, nombre: e.target.value })} placeholder="Laura Gómez" className={inputCls} /></Field>
            </div>
            <Field label={nuevo ? "Contraseña" : "Nueva contraseña"} hint={nuevo ? "(mínimo 8)" : "(déjala vacía para no cambiarla)"}>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <input type={ver ? "text" : "password"} value={f.password || ""} onChange={(e) => setF({ ...f, password: e.target.value })} className={inputCls + " pr-11 font-mono"} autoComplete="new-password" />
                  <button type="button" onClick={() => setVer(!ver)} className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center text-neutral-500" aria-label={ver ? "Ocultar" : "Ver"}>{ver ? <EyeOff size={17} /> : <Eye size={17} />}</button>
                </div>
                <Btn type="button" variant="ghost" onClick={() => { setVer(true); setF({ ...f, password: generarClave() }); }}><RefreshCw size={15} />Generar</Btn>
              </div>
            </Field>
            <Field label="Catálogos que puede administrar">
              <div className="grid gap-1.5 sm:grid-cols-2">
                {cats.map((c) => {
                  const on = !!f.catalogos?.includes(c.id);
                  return (
                    <label key={c.id} className={`flex cursor-pointer items-center gap-2.5 rounded-xl border p-3 font-normal ${on ? "border-neutral-900 bg-neutral-50" : "border-neutral-200"}`}>
                      <input type="checkbox" checked={on} onChange={() => setF({ ...f, catalogos: on ? f.catalogos!.filter((x) => x !== c.id) : [...(f.catalogos || []), c.id] })} className="size-4 accent-neutral-900" />
                      <span className="text-lg">{c.icono}</span><span className="text-sm font-semibold">{c.nombre}</span>
                      {c.tipo === "tenis" && <small className="text-[11px] text-neutral-500">(solo pedidos)</small>}
                    </label>
                  );
                })}
              </div>
            </Field>
            <p className="rounded-xl bg-amber-50 p-3 text-[12.5px] text-amber-800">Este usuario solo verá sus catálogos y sus pedidos. Nunca ve tu proveedor, costos, márgenes, ajustes ni otros catálogos.</p>
            <Btn onClick={guardar} disabled={guardando} className="h-12">{nuevo ? "Crear usuario" : "Guardar cambios"}</Btn>
          </div>
        )}
      </Modal>
      <ConfirmDialog open={!!borrar} danger title={`¿Eliminar a @${borrar?.usuario}?`} text="Pierde el acceso al panel de inmediato. Sus productos se conservan." confirmLabel="Sí, eliminar" onConfirm={eliminar} onCancel={() => setBorrar(null)} />
    </Page>
  );
}
