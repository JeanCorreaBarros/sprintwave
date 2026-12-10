"use client";
import { AnimatePresence, motion } from "motion/react";
import { ClipboardList, Copy, Eye, EyeOff, Pencil, Plus, RefreshCw, UserRound } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { api, useAdmin } from "@/components/admin/AdminData";
import { Btn, Card, Field, inputCls, Page, Pill, Stat, Switch } from "@/components/admin/ui";
import { Modal } from "@/components/ui/Modal";
import { money } from "@/lib/format";

type V = { id: string; usuario: string; nombre: string; celular?: string; activo: boolean; creado: string; pedidos: number; total: number; cancelados: number };
type Form = Partial<V> & { password?: string };

/** Contraseña aleatoria fácil de dictar (sin 0/O ni 1/l) */
function generarClave() {
  const a = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from(crypto.getRandomValues(new Uint32Array(12)), (n) => a[n % a.length]).join("");
}

export default function Vendedores() {
  const { A, toast } = useAdmin();
  const [lista, setLista] = useState<V[] | null>(null);
  const [dias, setDias] = useState(30);
  const [f, setF] = useState<Form | null>(null);
  const [ver, setVer] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const cargar = useCallback(() => api<{ vendedores: V[]; dias: number }>("/api/admin/vendedores").then((r) => { setLista(r.vendedores); setDias(r.dias); }).catch((e) => toast(e.message, "err")), [toast]);
  useEffect(() => { cargar(); }, [cargar]);
  const sitio = (A?.sitio || (typeof location !== "undefined" ? location.origin : "")).replace(/\/$/, "");
  const linkDe = (v: V) => `${sitio}/?v=${v.id}`;
  const copiar = (t: string) => navigator.clipboard.writeText(t).then(() => toast("Link copiado ✔")).catch(() => toast("No se pudo copiar", "err"));

  const nuevo = !!f && !f.id;
  const guardar = async () => {
    if (!f) return;
    setGuardando(true);
    try {
      const r = await api<{ vendedor: V }>("/api/admin/vendedores", { id: f.id, usuario: f.usuario, nombre: f.nombre, celular: f.celular || "", password: f.password }, nuevo ? "POST" : "PATCH");
      toast(nuevo ? `Vendedor ${r.vendedor.nombre} creado ✔ Pásale su usuario y contraseña` : "Vendedor actualizado ✔");
      setF(null); cargar();
    } catch (e) { toast((e as Error).message, "err"); }
    setGuardando(false);
  };
  const activar = async (v: V, activo: boolean) => {
    setLista((l) => l && l.map((x) => (x.id === v.id ? { ...x, activo } : x)));
    try { await api("/api/admin/vendedores", { id: v.id, activo }, "PATCH"); toast(activo ? `${v.nombre} activado` : `${v.nombre} desactivado: sus links ya no asignan ventas`); }
    catch (e) { toast((e as Error).message, "err"); cargar(); }
  };
  const guardarDias = async () => {
    try { const r = await api<{ dias: number }>("/api/admin/vendedores", { dias }, "PATCH"); setDias(r.dias); toast(`Los links ahora duran ${r.dias} días ✔`); }
    catch (e) { toast((e as Error).message, "err"); }
  };
  const activos = (lista || []).filter((v) => v.activo);

  return (
    <Page title="Vendedores" sub="Cada vendedor tiene su propio acceso (solo para vender) y sus links con un ID. Las ventas que lleguen por sus links quedan a su nombre."
      actions={<Btn onClick={() => { setVer(true); setF({ usuario: "", nombre: "", celular: "", password: generarClave() }); }}><Plus size={16} />Nuevo vendedor</Btn>}>
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <Stat label="Vendedores activos" value={activos.length} />
        <Stat label="Pedidos por vendedores" value={(lista || []).reduce((s, v) => s + v.pedidos, 0)} />
        <Stat label="Ventas por vendedores" value={money((lista || []).reduce((s, v) => s + v.total, 0))} tone="green" />
      </div>

      <Card title="¿Cómo se asigna una venta?">
        <div className="grid gap-3 text-sm text-neutral-700 md:grid-cols-[1fr_260px]">
          <ul className="grid list-disc gap-1 pl-5">
            <li>El cliente abre un link con el ID del vendedor (por ejemplo <code className="rounded bg-neutral-100 px-1">?v=ab12cd</code>). La tienda guarda esa referencia en su navegador.</li>
            <li>Si hace un pedido mientras la referencia esté vigente, el pedido queda a nombre de ese vendedor. Lo comprueba el servidor: IDs falsos o de vendedores desactivados no asignan nada.</li>
            <li><b>Si llega por links de dos vendedores, gana el último link que abrió.</b> Si no estás de acuerdo, reasígnalo a mano desde Pedidos.</li>
          </ul>
          <Field label="La referencia dura" hint="(días)">
            <div className="flex gap-2">
              <input type="number" min={1} max={365} value={dias} onChange={(e) => setDias(Number(e.target.value))} className={inputCls} />
              <Btn variant="ghost" onClick={guardarDias}>Guardar</Btn>
            </div>
          </Field>
        </div>
      </Card>

      {lista && !lista.length && <p className="py-8 text-center text-sm text-neutral-500">Aún no has creado vendedores.</p>}
      <div className="grid gap-2.5">
        <AnimatePresence initial={false}>
          {lista?.map((v) => (
            <motion.div key={v.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
              className={`flex flex-wrap items-center gap-3 rounded-2xl border border-neutral-200 bg-white p-4 ${v.activo ? "" : "opacity-60"}`}>
              <span className="grid size-11 place-items-center rounded-full bg-neutral-100"><UserRound size={20} /></span>
              <div className="min-w-[180px] flex-1">
                <b>{v.nombre}</b> <span className="font-mono text-sm text-neutral-500">@{v.usuario}</span>
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  <Pill tone="blue">ID {v.id}</Pill>
                  <button onClick={() => copiar(linkDe(v))} className="inline-flex items-center gap-1 rounded-full border border-neutral-200 px-2 py-0.5 text-[12px] font-semibold text-neutral-600 hover:bg-neutral-50"><Copy size={12} />Copiar link de la tienda</button>
                </div>
              </div>
              <div className="text-right text-sm">
                <b>{money(v.total)}</b>
                <small className="block text-neutral-500">{v.pedidos} pedido{v.pedidos === 1 ? "" : "s"}{v.cancelados ? ` · ${v.cancelados} cancelado${v.cancelados === 1 ? "" : "s"}` : ""}</small>
              </div>
              <Link href={`/admin/pedidos?vendedor=${v.id}`} className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-neutral-200 px-3 text-sm font-semibold hover:bg-neutral-50"><ClipboardList size={15} />Pedidos</Link>
              <Switch on={v.activo} onChange={(x) => activar(v, x)} label={v.activo ? "Activo" : "Desactivado"} />
              <button onClick={() => { setVer(false); setF({ ...v, password: "" }); }} className="grid size-10 place-items-center rounded-xl border border-neutral-200 hover:bg-neutral-50" aria-label="Editar"><Pencil size={15} /></button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <Modal open={!!f} onClose={() => setF(null)} title={nuevo ? "Nuevo vendedor" : `Editar @${f?.usuario}`} wide>
        {f && (
          <div className="grid gap-3.5 text-neutral-900">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Nombre"><input value={f.nombre || ""} onChange={(e) => setF({ ...f, nombre: e.target.value })} placeholder="Laura Gómez" className={inputCls} /></Field>
              <Field label="Usuario" hint="(para entrar)">
                <input value={f.usuario || ""} disabled={!nuevo} onChange={(e) => setF({ ...f, usuario: e.target.value.toLowerCase().replace(/\s/g, "") })} placeholder="laura.ventas" className={inputCls} autoCapitalize="none" />
              </Field>
            </div>
            <Field label="Celular" hint="(opcional)"><input value={f.celular || ""} inputMode="tel" onChange={(e) => setF({ ...f, celular: e.target.value })} placeholder="300 123 4567" className={inputCls} /></Field>
            <Field label={nuevo ? "Contraseña" : "Nueva contraseña"} hint={nuevo ? "(mínimo 8)" : "(déjala vacía para no cambiarla)"}>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <input type={ver ? "text" : "password"} value={f.password || ""} onChange={(e) => setF({ ...f, password: e.target.value })} className={inputCls + " pr-11 font-mono"} autoComplete="new-password" />
                  <button type="button" onClick={() => setVer(!ver)} className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center text-neutral-500" aria-label={ver ? "Ocultar" : "Ver"}>{ver ? <EyeOff size={17} /> : <Eye size={17} />}</button>
                </div>
                <Btn type="button" variant="ghost" onClick={() => { setVer(true); setF({ ...f, password: generarClave() }); }}><RefreshCw size={15} />Generar</Btn>
              </div>
            </Field>
            <p className="rounded-xl bg-amber-50 p-3 text-[12.5px] text-amber-800">El vendedor solo puede copiar links de productos, crear y compartir afiches y ver sus propias ventas. Nunca ve tu proveedor, costos, márgenes, el % mayorista ni los ajustes.</p>
            <Btn onClick={guardar} disabled={guardando} className="h-12">{nuevo ? "Crear vendedor" : "Guardar cambios"}</Btn>
          </div>
        )}
      </Modal>
    </Page>
  );
}
