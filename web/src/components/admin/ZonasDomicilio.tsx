"use client";
import { Plus, Save, Trash2, Undo2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { calcularDomicilio, DOMICILIOS_DEFAULT, limpiarDomicilios, type ConfigDomicilios } from "@/lib/domicilios";
import { useAdmin } from "./AdminData";
import { recargarMensajes } from "./MensajesPedido";
import { Btn, Card, inputCls } from "./ui";

const money = (n: number) => "$" + n.toLocaleString("es-CO");

/** Valor del domicilio por zona: se usa en el mensaje "Cómo manejamos los pedidos" de cada pedido */
export function ZonasDomicilio() {
  const { A, save, toast } = useAdmin();
  const [c, setC] = useState<ConfigDomicilios | null>(null);
  const [guardado, setGuardado] = useState("");
  const [prueba, setPrueba] = useState("Soledad");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (A && !c) { const x = A.domicilios || DOMICILIOS_DEFAULT; setC(x); setGuardado(JSON.stringify(x)); }
  }, [A, c]);
  const res = useMemo(() => (c ? calcularDomicilio(c, { ciudad: prueba }, 1, 0) : null), [c, prueba]);
  if (!A || !c) return null;

  const cambios = JSON.stringify(c) !== guardado;
  const setZ = (i: number, patch: Partial<ConfigDomicilios["zonas"][number]>) => setC({ ...c, zonas: c.zonas.map((z, k) => (k === i ? { ...z, ...patch } : z)) });
  const guardar = async () => {
    setBusy(true);
    try {
      const a = await save({ domicilios: limpiarDomicilios(c) });
      const x = a.domicilios || DOMICILIOS_DEFAULT;
      setC(x); setGuardado(JSON.stringify(x)); recargarMensajes();
      toast("Valores de domicilio guardados ✔");
    } catch (e) { toast((e as Error).message, "err"); }
    finally { setBusy(false); }
  };

  return (
    <Card title="🛵 Valor del domicilio por zona" className="lg:col-span-2"
      right={<Btn variant="green" onClick={guardar} disabled={!cambios || busy}><Save size={16} />{busy ? "Guardando…" : cambios ? "Guardar zonas" : "Guardado"}</Btn>}>
      <p className="mb-3 text-[13px] text-neutral-600">
        Según la ciudad (o la dirección) que escribe el cliente, el mensaje <b>“Cómo manejamos los pedidos”</b> le dice cuánto vale su domicilio y el total con domicilio.
        {A.envioGratisDesde ? <> Desde <b>{A.envioGratisDesde} pares</b> sale <b>GRATIS</b>.</> : null}
      </p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead><tr className="text-left text-[11.5px] uppercase tracking-wider text-neutral-500">
            <th className="pb-2 pr-2">Zona</th><th className="pb-2 pr-2">Valor del domicilio</th><th className="pb-2 pr-2">Otras formas de escribirla <small className="normal-case tracking-normal">(separadas por coma)</small></th><th />
          </tr></thead>
          <tbody>
            {c.zonas.map((z, i) => (
              <tr key={z.id} className="align-top">
                <td className="py-1 pr-2"><input className={`${inputCls} py-2`} value={z.nombre} placeholder="Ej: Puerto Colombia" onChange={(e) => setZ(i, { nombre: e.target.value })} /></td>
                <td className="py-1 pr-2">
                  <div className="relative"><span className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">$</span>
                    <input inputMode="numeric" className={`${inputCls} py-2 pl-6`} value={z.valor ? z.valor.toLocaleString("es-CO") : ""} placeholder="0"
                      onChange={(e) => setZ(i, { valor: Number(e.target.value.replace(/\D/g, "")) || 0 })} /></div>
                </td>
                <td className="py-1 pr-2"><input className={`${inputCls} py-2`} value={z.alias.join(", ")} placeholder="Ej: pto colombia, puerto"
                  onChange={(e) => setZ(i, { alias: e.target.value.split(",").map((x) => x.trimStart()) })} /></td>
                <td className="py-1"><button onClick={() => setC({ ...c, zonas: c.zonas.filter((_, k) => k !== i) })} aria-label="Quitar zona"
                  className="grid size-10 place-items-center rounded-lg text-neutral-400 hover:bg-red-50 hover:text-red-600"><Trash2 size={16} /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        <Btn variant="ghost" onClick={() => setC({ ...c, zonas: [...c.zonas, { id: Math.random().toString(36).slice(2, 9), nombre: "", valor: 0, alias: [] }] })}><Plus size={16} />Agregar zona</Btn>
        <Btn variant="ghost" onClick={() => setC(DOMICILIOS_DEFAULT)}><Undo2 size={16} />Valores sugeridos</Btn>
      </div>

      <div className="mt-4 grid gap-4 border-t border-neutral-100 pt-4 sm:grid-cols-2">
        <label className="grid gap-1.5 text-[13px] font-semibold">
          <span>Otras ciudades <small className="font-normal text-neutral-500">(vacío = “por confirmar”)</small></span>
          <div className="relative"><span className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">$</span>
            <input inputMode="numeric" className={`${inputCls} pl-6`} value={c.otras === null ? "" : c.otras.toLocaleString("es-CO")} placeholder="por confirmar"
              onChange={(e) => { const d = e.target.value.replace(/\D/g, ""); setC({ ...c, otras: d ? Number(d) : null }); }} /></div>
        </label>
        <label className="grid gap-1.5 text-[13px] font-semibold">
          <span>Prueba: ¿qué ciudad escribió el cliente?</span>
          <input className={inputCls} value={prueba} onChange={(e) => setPrueba(e.target.value)} placeholder="Ej: B/quilla" />
          {res && <small className="font-medium text-emerald-700">🚚 Domicilio a {res.zona}: {res.valor === null ? "por confirmar" : money(res.valor)}</small>}
        </label>
      </div>
      <p className="mt-3 text-[12px] text-neutral-500">Los valores sugeridos son un estimado de mensajería en moto en el Atlántico (Barranquilla $6.000–$10.000; Soledad $8.000–$12.000). Ajústalos a lo que te cobra tu mensajero.</p>
    </Card>
  );
}
