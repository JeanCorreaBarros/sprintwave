"use client";
import { AnimatePresence, motion } from "motion/react";
import { Eye, Globe, Laptop, MapPin, ShoppingBag, Smartphone, Tablet, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "@/components/admin/AdminData";
import { Card, Page, Stat } from "@/components/admin/ui";

type Activo = { id: string; ip?: string; bolsa?: { n: string; t: string; q: number }[]; ciudad: string; region: string; pais: string; cc: string; inicio: number; ultimo: number; pagina: string; producto: string | null; disp: string; origen: string; carrito: number; actividad?: string | null };
type Resumen = {
  ahora: number; activos: Activo[];
  hoy: { unicos: number; vistas: number; pedidos: number; ciudades: Record<string, number>; paises: Record<string, number>; productos: Record<string, number>; origenes: Record<string, number>; disp: Record<string, number>; horas: number[] };
  semana: { fecha: string; unicos: number; vistas: number; pedidos: number }[];
};

const Pais = ({ cc }: { cc: string }) => <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-neutral-900 text-xs font-black tracking-wider text-white">{cc ? cc.toUpperCase() : <Globe size={18} />}</span>;
const DispIcon = ({ d }: { d: string }) => (d === "Computador" ? <Laptop size={15} /> : d === "Tablet" ? <Tablet size={15} /> : <Smartphone size={15} />);
const hace = (ms: number) => { const s = Math.max(0, Math.round(ms / 1000)); return s < 60 ? `${s}s` : s < 3600 ? `${Math.floor(s / 60)} min` : `${Math.floor(s / 3600)} h ${Math.floor((s % 3600) / 60)} min`; };
const top = (o: Record<string, number>, n = 6) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n);

function Barras({ datos, vacio }: { datos: [string, number][]; vacio: string }) {
  const max = Math.max(1, ...datos.map((d) => d[1]));
  if (!datos.length) return <p className="py-4 text-center text-sm text-neutral-400">{vacio}</p>;
  return (
    <ul className="grid gap-2">
      {datos.map(([k, v], i) => (
        <li key={k} className="grid grid-cols-[1fr_auto] items-center gap-x-3 text-sm">
          <span className="truncate font-medium">{k}</span><b>{v}</b>
          <div className="col-span-2 h-1.5 overflow-hidden rounded-full bg-neutral-100">
            <motion.div className="h-full rounded-full bg-neutral-900" initial={{ width: 0 }} animate={{ width: `${(v / max) * 100}%` }} transition={{ delay: i * 0.05 }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function EnVivo() {
  const [r, setR] = useState<Resumen | null>(null);
  const [err, setErr] = useState("");
  const [, tick] = useState(0);
  useEffect(() => {
    let vivo = true;
    const cargar = () => api<Resumen>("/api/admin/visitas").then((x) => { if (vivo) { setR(x); setErr(""); } }).catch((e) => setErr(e.message));
    cargar();
    const t = setInterval(cargar, 5000), t2 = setInterval(() => tick((x) => x + 1), 1000);
    return () => { vivo = false; clearInterval(t); clearInterval(t2); };
  }, []);

  const n = r?.activos.length ?? 0;
  const conCarrito = r?.activos.filter((a) => a.carrito > 0).length ?? 0;
  const ciudadesAhora = r ? top(r.activos.reduce<Record<string, number>>((o, a) => { const k = `${a.ciudad || a.pais}${a.cc ? ` · ${a.cc}` : ""}`; o[k] = (o[k] || 0) + 1; return o; }, {}), 8) : [];
  const maxSemana = Math.max(1, ...(r?.semana.map((s) => s.unicos) || [1]));
  const maxHora = Math.max(1, ...(r?.hoy.horas || [1]));
  const conversion = r && r.hoy.unicos ? (r.hoy.pedidos / r.hoy.unicos) * 100 : 0;

  return (
    <Page title="En vivo" sub="Quién está viendo tu catálogo en este momento y desde dónde. Se actualiza solo cada 5 segundos.">
      {err && <p className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{err}</p>}
      <div className="grid gap-5 lg:grid-cols-[1fr_1.4fr]">
        <motion.div layout className="relative overflow-hidden rounded-3xl bg-neutral-950 p-7 text-white">
          <motion.div className="absolute -right-16 -top-16 size-56 rounded-full bg-emerald-500/20 blur-3xl" animate={{ scale: [1, 1.25, 1] }} transition={{ repeat: Infinity, duration: 4 }} />
          <div className="relative flex items-center gap-2 text-xs font-bold uppercase tracking-[.2em] text-emerald-400">
            <span className="relative flex size-2.5"><span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" /><span className="relative inline-flex size-2.5 rounded-full bg-emerald-400" /></span>
            Ahora mismo
          </div>
          <AnimatePresence mode="popLayout">
            <motion.p key={n} initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -30, opacity: 0 }} className="relative mt-2 font-display text-7xl font-black">{r ? n : "…"}</motion.p>
          </AnimatePresence>
          <p className="relative text-white/70">persona{n === 1 ? "" : "s"} viendo tu catálogo</p>
          {conCarrito > 0 && <p className="relative mt-3 inline-flex items-center gap-2 rounded-full bg-amber-400/15 px-3 py-1 text-sm font-semibold text-amber-300"><ShoppingBag size={14} />{conCarrito} con productos en la bolsa</p>}
          <div className="relative mt-6 grid gap-2">
            {ciudadesAhora.map(([k, v]) => (
              <motion.div layout key={k} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="flex items-center justify-between rounded-xl bg-white/5 px-3 py-2 text-sm">
                <span className="flex items-center gap-2"><MapPin size={14} className="text-white/40" />{k}</span><b>{v}</b>
              </motion.div>
            ))}
          </div>
        </motion.div>

        <Card title={`Visitantes activos (${n})`}>
          {!n && <p className="py-10 text-center text-sm text-neutral-500">Nadie conectado en este momento. Comparte tu catálogo en tus estados 😉</p>}
          <ul className="grid max-h-[420px] gap-2 overflow-y-auto">
            <AnimatePresence initial={false}>
              {r?.activos.map((a) => (
                <motion.li key={a.id} layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, x: 30 }}
                  className="flex items-center gap-3 rounded-2xl border border-neutral-200 p-3">
                  <Pais cc={a.cc} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{a.ciudad || a.pais}{a.region && a.region !== a.ciudad ? <span className="font-normal text-neutral-500"> · {a.region}</span> : null}</p>
                    <p className="flex flex-wrap items-center gap-x-2 text-xs text-neutral-500">
                      <span className="inline-flex items-center gap-1"><DispIcon d={a.disp} />{a.disp}</span>· vino de {a.origen} · hace {hace(Date.now() - a.inicio)} en el sitio
                    </p>
                    {a.ip && <p className="mt-0.5 text-xs text-neutral-500">IP <span className="select-all font-mono text-neutral-700">{a.ip}</span></p>}
                    <p className="mt-1 truncate text-sm"><Eye size={13} className="mr-1 inline text-neutral-400" />{a.producto ? <>Viendo <b>{a.producto}</b></> : <>En <b>{a.pagina}</b></>}</p>
                    {!!a.bolsa?.length && (
                      <ul className="mt-2 grid gap-1 rounded-xl bg-amber-50 p-2 text-xs">
                        <li className="flex items-center gap-1 font-bold text-amber-800"><ShoppingBag size={12} />En la bolsa</li>
                        {a.bolsa.map((it, i) => (
                          <li key={i} className="flex justify-between gap-2"><span className="truncate font-semibold">{it.n}</span><span className="shrink-0 text-neutral-600">Talla {it.t} · x{it.q}</span></li>
                        ))}
                      </ul>
                    )}
                    {a.actividad && <p className="mt-1 inline-flex max-w-full items-center gap-1.5 truncate rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700"><span className="size-1.5 shrink-0 animate-pulse rounded-full bg-emerald-500" />{a.actividad}</p>}
                  </div>
                  {a.carrito > 0 && <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800"><ShoppingBag size={12} />{a.carrito}</span>}
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </Card>
      </div>

      <div className="my-5 grid gap-3 sm:grid-cols-4">
        <Stat label="Visitantes hoy" value={r?.hoy.unicos ?? "…"} />
        <Stat label="Páginas vistas hoy" value={r?.hoy.vistas ?? "…"} />
        <Stat label="Pedidos hoy" value={r?.hoy.pedidos ?? "…"} tone="green" />
        <Stat label="Conversión" value={`${conversion.toFixed(1)}%`} sub="pedidos / visitantes" />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card title="Ciudades hoy"><Barras datos={top(r?.hoy.ciudades || {}, 8)} vacio="Sin visitas todavía" /></Card>
        <Card title="Productos más vistos hoy"><Barras datos={top(r?.hoy.productos || {}, 8)} vacio="Aún nadie abrió un producto" /></Card>
        <Card title="¿De dónde llegan?"><Barras datos={top({ ...(r?.hoy.origenes || {}) }, 6)} vacio="Sin datos" />
          <div className="mt-4 border-t border-neutral-100 pt-3"><Barras datos={top(r?.hoy.disp || {}, 4)} vacio="" /></div></Card>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card title="Visitantes por hora (hoy)">
          <div className="flex h-36 items-end gap-1">
            {(r?.hoy.horas || Array(24).fill(0)).map((v, h) => (
              <div key={h} className="group relative flex flex-1 flex-col items-center justify-end">
                <motion.div className="w-full rounded-t bg-neutral-900" initial={{ height: 0 }} animate={{ height: `${(v / maxHora) * 100}%` }} style={{ minHeight: v ? 3 : 1, opacity: v ? 1 : 0.15 }} />
                <span className="pointer-events-none absolute -top-6 hidden rounded bg-neutral-900 px-1.5 text-[11px] text-white group-hover:block">{v}</span>
              </div>
            ))}
          </div>
          <div className="mt-1 flex justify-between text-[11px] text-neutral-400"><span>12 a. m.</span><span>6 a. m.</span><span>12 p. m.</span><span>6 p. m.</span><span>11 p. m.</span></div>
        </Card>
        <Card title="Últimos 7 días" right={<span className="inline-flex items-center gap-1 text-xs text-neutral-500"><Users size={13} />visitantes</span>}>
          <div className="flex h-36 items-end gap-3">
            {r?.semana.map((s) => (
              <div key={s.fecha} className="flex flex-1 flex-col items-center justify-end gap-1">
                <b className="text-xs">{s.unicos}</b>
                <motion.div className="w-full rounded-t-lg bg-emerald-500" initial={{ height: 0 }} animate={{ height: `${(s.unicos / maxSemana) * 100}%` }} style={{ minHeight: 2 }} />
                <span className="text-[11px] text-neutral-500">{new Date(s.fecha + "T12:00").toLocaleDateString("es-CO", { weekday: "short" })}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
      <p className="mt-4 text-xs text-neutral-500">Solo tú lo ves. La IP y la bolsa se muestran mientras la persona está conectada y no se guardan; la ubicación es aproximada (ciudad).</p>
    </Page>
  );
}
