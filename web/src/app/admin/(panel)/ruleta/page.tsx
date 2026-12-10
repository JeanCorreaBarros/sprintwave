"use client";
import { animate, motion, useMotionValue } from "motion/react";
import { ArrowDown, ArrowUp, ExternalLink, Loader2, Plus, Power, RotateCw, Save, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { api, useAdmin } from "@/components/admin/AdminData";
import { Btn, Card, Field, inputCls, Page, Pill, Segmented, Stat, Switch } from "@/components/admin/ui";
import { ConfirmDialog } from "@/components/ui/Modal";
import { anguloFinal, RuedaRuleta } from "@/components/catalog/RuedaRuleta";
import { limpiarRuleta, listaTerminos, RULETA_DEFAULT, terminosAuto, TIPOS_PREMIO, type ConfigRuleta, type PremioRuleta, type TipoPremio } from "@/lib/ruleta";
import { money } from "@/lib/format";

const COLORES = ["#16a34a", "#2563eb", "#db2777", "#f59e0b", "#7c3aed", "#0891b2", "#dc2626", "#111111", "#6b7280"];
type Resumen = { giros: number; ganados: number; usados: number; vigentes: number; participantes: number; reiniciado: string | null };

export default function RuletaPage() {
  const { A, save, toast } = useAdmin();
  const [c, setC] = useState<ConfigRuleta | null>(null);
  const [busy, setBusy] = useState(false);
  const [prendiendo, setPrendiendo] = useState(false);
  const [reiniciar, setReiniciar] = useState(false);
  const [res, setRes] = useState<Resumen | null>(null);
  const [prueba, setPrueba] = useState<string>("");
  const guardado = useRef("");
  const rot = useMotionValue(0);

  useEffect(() => {
    if (A && !c) { const x = limpiarRuleta(A.ruleta || RULETA_DEFAULT); setC(x); guardado.current = JSON.stringify(x); }
  }, [A, c]);
  useEffect(() => { api<Resumen>("/api/admin/ruleta").then(setRes).catch(() => {}); }, []);

  if (!A || !c) return null;
  const set = (p: Partial<ConfigRuleta>) => setC({ ...c, ...p });
  const setP = (i: number, p: Partial<PremioRuleta>) => set({ premios: c.premios.map((x, k) => (k === i ? { ...x, ...p } : x)) });
  const mover = (i: number, d: number) => {
    const j = i + d; if (j < 0 || j >= c.premios.length) return;
    const l = [...c.premios]; [l[i], l[j]] = [l[j], l[i]]; set({ premios: l });
  };
  const agregar = () => set({ premios: [...c.premios, { id: `p${Date.now().toString(36)}`, texto: "Nuevo premio", tipo: "pct", valor: 5, color: COLORES[c.premios.length % COLORES.length], peso: 10 }] });
  const suma = c.premios.reduce((a, p) => a + (Number(p.peso) || 0), 0);
  const pct = (p: PremioRuleta) => (suma > 0 ? ((Number(p.peso) || 0) / suma) * 100 : 0);
  const conPremio = c.premios.filter((p) => p.tipo !== "nada").reduce((a, p) => a + pct(p), 0);
  const cambios = JSON.stringify(c) !== guardado.current;
  const problemas = [
    c.premios.length < 2 && "Pon al menos 2 casillas.",
    suma <= 0 && "Algún premio debe tener probabilidad mayor a 0.",
  ].filter(Boolean) as string[];

  const guardar = async () => {
    setBusy(true);
    try {
      const a = await save({ ruleta: c });
      const x = limpiarRuleta(a.ruleta);
      setC(x); guardado.current = JSON.stringify(x);
      toast(x.activa ? "Ruleta guardada y activa en tu tienda ✔" : "Ruleta guardada (apagada) ✔");
    } catch (e) { toast((e as Error).message, "err"); }
    finally { setBusy(false); }
  };
  // Interruptor principal: prende o apaga el juego al instante (guarda solo eso; lo demás que estés editando sigue sin guardar)
  const prenderApagar = async (activa: boolean) => {
    const guardada = limpiarRuleta(JSON.parse(guardado.current));
    if (activa && !limpiarRuleta({ ...guardada, activa: true }).premios.some((p) => p.peso > 0)) return toast("Primero guarda premios con probabilidad mayor a 0", "err");
    if (activa && guardada.premios.length < 2) return toast("Primero guarda al menos 2 casillas", "err");
    setPrendiendo(true);
    try {
      const a = await save({ ruleta: { ...guardada, activa } });
      const x = limpiarRuleta(a.ruleta);
      guardado.current = JSON.stringify(x);
      setC((cur) => (cur ? { ...cur, activa: x.activa } : cur));
      toast(x.activa ? "🎡 Ruleta ACTIVADA: tus clientes ya la ven" : "Ruleta DESACTIVADA: tus clientes ya no la ven");
    } catch (e) { toast((e as Error).message, "err"); }
    finally { setPrendiendo(false); }
  };
  const reiniciarGiros = async () => {
    setReiniciar(false);
    try { setRes(await api<Resumen>("/api/admin/ruleta", { accion: "reiniciar" })); toast("Giros reiniciados: todos pueden volver a girar 🎡"); }
    catch (e) { toast((e as Error).message, "err"); }
  };
  // Vista previa: un giro de prueba aquí mismo (con tus probabilidades sin guardar; no entrega premios)
  const girarPrueba = () => {
    if (suma <= 0) return;
    let n = Math.random() * suma, i = 0;
    for (; i < c.premios.length - 1; i++) { n -= Number(c.premios[i].peso) || 0; if (n < 0) break; }
    setPrueba("");
    animate(rot, anguloFinal(rot.get(), i, c.premios.length, 5), { duration: 4.2, ease: [0.12, 0.75, 0.2, 1] }).then(() => setPrueba(c.premios[i].texto));
  };

  return (
    <Page title="Juegos de premios" sub="Activa o desactiva los juegos de tu tienda. El premio que gane el cliente se aplica solo en su pedido."
      actions={<div className="flex gap-2">
        <a href="/" target="_blank" rel="noreferrer"><Btn variant="ghost"><ExternalLink size={16} />Ver tienda</Btn></a>
        <Btn onClick={guardar} disabled={busy || !cambios || (c.activa && problemas.length > 0)}><Save size={16} />{busy ? "Guardando…" : cambios ? "Guardar" : "Guardado"}</Btn>
      </div>}>
      {/* Juegos de la tienda: hoy la ruleta; aquí se agregan los que vengan después */}
      <div className="mb-5 grid gap-3">
        {[{ id: "ruleta", icono: "🎡", nombre: "Ruleta de premios", texto: "Botón de regalo en la tienda: el cliente gira y gana domicilio gratis o descuentos." }].map((j) => (
          <motion.div key={j.id} layout className={`flex flex-wrap items-center gap-4 rounded-2xl border-2 p-4 transition-colors ${c.activa ? "border-emerald-500 bg-emerald-50" : "border-neutral-200 bg-white"}`}>
            <span className="grid size-14 place-items-center rounded-2xl bg-white text-3xl shadow-sm">{j.icono}</span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2"><b className="text-[17px]">{j.nombre}</b>
                {c.activa ? <Pill tone="green">● Activa: tus clientes la ven</Pill> : <Pill>Desactivada: nadie la ve</Pill>}</div>
              <p className="mt-0.5 text-[13px] text-neutral-600">{j.texto}</p>
            </div>
            <button type="button" onClick={() => prenderApagar(!c.activa)} disabled={prendiendo} aria-pressed={c.activa}
              className={`inline-flex h-12 min-w-[170px] items-center justify-center gap-2 rounded-xl px-5 text-[15px] font-bold text-white shadow transition active:scale-[.97] disabled:opacity-60 ${c.activa ? "bg-red-600 hover:bg-red-700" : "bg-emerald-600 hover:bg-emerald-700"}`}>
              {prendiendo ? <Loader2 size={18} className="animate-spin" /> : <Power size={18} />}{c.activa ? "Desactivar juego" : "Activar juego"}
            </button>
          </motion.div>
        ))}
      </div>
      {res && (
        <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label="Giros" value={res.giros} />
          <Stat label="Premios ganados" value={res.ganados} />
          <Stat label="Usados en pedidos" value={res.usados} tone="green" />
          <Stat label="Premios vigentes" value={res.vigentes} sub="ganados, sin usar y sin vencer" />
        </div>
      )}
      <ConfirmDialog open={reiniciar} danger title="¿Reiniciar los giros?" confirmLabel="Sí, reiniciar"
        text="Todos los clientes (y todas las IP) podrán volver a girar, como en una campaña nueva. Los premios ya ganados se conservan."
        onCancel={() => setReiniciar(false)} onConfirm={reiniciarGiros} />
      <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
        <div>
          <Card title="🎡 Configuración de la ruleta" right={<Switch on={c.activa} onChange={(v) => { if (!prendiendo) prenderApagar(v); }} label={c.activa ? "Activa" : "Desactivada"} />}>
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Título" hint="lo que ve el cliente"><input className={inputCls} value={c.titulo} maxLength={40} onChange={(e) => set({ titulo: e.target.value })} /></Field>
              <Field label="Compra mínima para usar el premio" hint="0 = sin mínimo">
                <input className={inputCls} inputMode="numeric" value={c.compraMinima || ""} placeholder="0" onChange={(e) => set({ compraMinima: Number(e.target.value.replace(/\D/g, "")) || 0 })} />
              </Field>
              <Field label="¿Cuántas veces puede girar cada cliente?">
                <Segmented id="periodo" value={c.soloUnaVez ? "una" : "cada"} onChange={(v) => set({ soloUnaVez: v === "una" })}
                  options={[["una", "Una sola vez"], ["cada", "Cada cierto tiempo"]]} />
              </Field>
              {!c.soloUnaVez && (
                <Field label="Cada cuánto puede volver a girar" hint="horas (24 = un día, 168 = una semana)">
                  <input className={inputCls} type="number" min={1} max={2160} value={c.esperaHoras} onChange={(e) => set({ esperaHoras: Number(e.target.value) })} />
                </Field>
              )}
              <Field label="Días que dura el premio">
                <input className={inputCls} type="number" min={1} max={90} value={c.diasPremio} onChange={(e) => set({ diasPremio: Number(e.target.value) })} />
              </Field>
            </div>
            <p className="mt-3 text-[12.5px] text-neutral-500">
              {c.soloUnaVez ? "Cada cliente gira una sola vez (hasta que reinicies los giros)." : <>Un giro cada {c.esperaHoras} h{c.esperaHoras >= 24 ? ` (${Math.round((c.esperaHoras / 24) * 10) / 10} día${c.esperaHoras >= 48 ? "s" : ""})` : ""}.</>}
              {" "}La regla es por cliente <b>o</b> por IP: si alguien ya giró desde esa conexión, nadie más puede girar desde ella en ese periodo (en una misma wifi o con algunos operadores móviles, varias personas comparten IP: solo la primera podrá girar).
              Cada premio se usa una sola vez y vence a los {c.diasPremio} día{c.diasPremio > 1 ? "s" : ""}{c.compraMinima ? `; solo aplica en pedidos desde ${money(c.compraMinima)}` : ""}.
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-neutral-300 p-3">
              <span className="text-[13px] text-neutral-600">¿Nueva campaña? Reinicia los giros para que todos vuelvan a participar.
                {res?.reiniciado && <small className="block text-neutral-400">Último reinicio: {new Date(res.reiniciado).toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short" })}</small>}</span>
              <Btn variant="ghost" onClick={() => setReiniciar(true)}><RotateCw size={16} />Reiniciar giros</Btn>
            </div>
          </Card>

          <Card title="Premios y probabilidades" right={<Btn variant="ghost" onClick={agregar} disabled={c.premios.length >= 12}><Plus size={16} />Agregar</Btn>}>
            <p className="mb-3 rounded-xl bg-amber-50 px-3 py-2 text-[12.5px] text-amber-800">Los descuentos (% o $) valen por <b>un solo par o producto</b>, el que el cliente elija en su bolsa (si no elige, el de menor precio). El $ nunca pasa del precio de ese par.</p>
            <div className="hidden grid-cols-[34px_1.4fr_1.1fr_.8fr_.8fr_auto] gap-2 px-1 pb-2 text-[11.5px] font-semibold uppercase tracking-wider text-neutral-500 md:grid">
              <span>Color</span><span>Texto en la ruleta</span><span>Tipo</span><span>Valor</span><span>Peso</span><span />
            </div>
            <div className="grid gap-2.5">
              {c.premios.map((p, i) => (
                <motion.div layout key={p.id} className="grid grid-cols-[34px_1fr] items-center gap-2 rounded-xl border border-neutral-200 p-2 md:grid-cols-[34px_1.4fr_1.1fr_.8fr_.8fr_auto]">
                  <input type="color" value={p.color} onChange={(e) => setP(i, { color: e.target.value })} aria-label="Color" className="size-[34px] cursor-pointer rounded-lg border border-neutral-200 bg-white p-0.5" />
                  <input className={inputCls} value={p.texto} maxLength={24} onChange={(e) => setP(i, { texto: e.target.value })} aria-label="Texto" />
                  <select className={`${inputCls} col-span-2 md:col-span-1`} value={p.tipo} aria-label="Tipo"
                    onChange={(e) => { const tipo = e.target.value as TipoPremio; setP(i, { tipo, valor: tipo === "pct" ? 5 : tipo === "monto" ? 10000 : 0 }); }}>
                    {TIPOS_PREMIO.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                  </select>
                  <div className="relative col-span-2 md:col-span-1">
                    {p.tipo === "pct" || p.tipo === "monto" ? (
                      <>
                        <input className={`${inputCls} ${p.tipo === "pct" ? "pr-7" : "pl-6"}`} inputMode="numeric" value={p.valor || ""} aria-label="Valor"
                          onChange={(e) => setP(i, { valor: Number(e.target.value.replace(/\D/g, "")) || 0 })} />
                        <span className={`pointer-events-none absolute top-1/2 -translate-y-1/2 text-sm text-neutral-500 ${p.tipo === "pct" ? "right-3" : "left-3"}`}>{p.tipo === "pct" ? "%" : "$"}</span>
                      </>
                    ) : <span className="block px-1 text-[13px] text-neutral-400">—</span>}
                  </div>
                  <div className="col-span-2 flex items-center gap-2 md:col-span-1">
                    <input className={inputCls} type="number" min={0} step="any" value={p.peso} aria-label="Peso" onChange={(e) => setP(i, { peso: Math.max(0, Number(e.target.value) || 0) })} />
                    <span className="w-14 shrink-0 text-right text-[13px] font-bold tabular-nums">{pct(p).toFixed(1)}%</span>
                  </div>
                  <div className="col-span-2 flex justify-end gap-1 md:col-span-1">
                    <button type="button" onClick={() => mover(i, -1)} disabled={i === 0} aria-label="Subir" className="grid size-8 place-items-center rounded-lg hover:bg-neutral-100 disabled:opacity-30"><ArrowUp size={15} /></button>
                    <button type="button" onClick={() => mover(i, 1)} disabled={i === c.premios.length - 1} aria-label="Bajar" className="grid size-8 place-items-center rounded-lg hover:bg-neutral-100 disabled:opacity-30"><ArrowDown size={15} /></button>
                    <button type="button" onClick={() => set({ premios: c.premios.filter((_, k) => k !== i) })} aria-label="Borrar" className="grid size-8 place-items-center rounded-lg text-red-600 hover:bg-red-50"><Trash2 size={15} /></button>
                  </div>
                </motion.div>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-neutral-50 px-3 py-2.5 text-[13px]">
              <span>Suma de pesos: <b className="tabular-nums">{Math.round(suma * 100) / 100}</b> {Math.abs(suma - 100) < 0.01 ? <Pill tone="green">= 100%</Pill> : <small className="text-neutral-500">(cada % = peso ÷ suma)</small>}</span>
              <span>Probabilidad de ganar algo: <b className="tabular-nums">{conPremio.toFixed(1)}%</b></span>
            </div>
            {problemas.map((m) => <p key={m} className="mt-2 text-[13px] font-semibold text-red-600">{m}</p>)}
            <p className="mt-3 text-[12.5px] text-neutral-500">El sorteo lo hace tu servidor con estos pesos. Los clientes solo ven los textos y colores, nunca las probabilidades.</p>
          </Card>

          <Card title="📜 Términos y condiciones" right={<Segmented id="term" value={c.terminos ? "mios" : "auto"}
            onChange={(v) => set({ terminos: v === "mios" ? (c.terminos || terminosAuto(c).join("\n")) : "" })}
            options={[["auto", "Automáticos"], ["mios", "Los míos"]]} />}>
            {c.terminos ? (
              <>
                <p className="mb-2 text-[12.5px] text-neutral-500">Escribe una condición por línea (hasta 30). El cliente los ve numerados debajo de la ruleta. Recuerda guardar.</p>
                <textarea value={c.terminos} onChange={(e) => set({ terminos: e.target.value.slice(0, 4000) })} rows={12}
                  className="w-full rounded-xl border border-neutral-200 p-3 text-[13px] leading-relaxed outline-none focus:border-neutral-900" />
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[12px] text-neutral-500">
                  <span>{c.terminos.split("\n").filter((l) => l.trim()).length} líneas · {c.terminos.length}/4000 letras</span>
                  <button onClick={() => set({ terminos: terminosAuto(c).join("\n") })} className="font-semibold underline underline-offset-4">Empezar de nuevo desde los automáticos</button>
                </div>
              </>
            ) : (
              <>
                <p className="mb-2 text-[12.5px] text-neutral-500">Se arman solos con tu configuración (espera entre giros, días del premio, compra mínima). Para cambiarlos, elige <b>Los míos</b>.</p>
                <ol className="grid list-decimal gap-1 rounded-xl bg-neutral-50 py-3 pl-8 pr-3 text-[12.5px] leading-relaxed text-neutral-600">
                  {listaTerminos(c).map((t) => <li key={t}>{t}</li>)}
                </ol>
              </>
            )}
            <p className="mt-3 text-[12px] text-neutral-500">Consejo: no pongas aquí las probabilidades; basta con decir que no todas las casillas salen igual.</p>
          </Card>
        </div>

        <Card title="Vista previa" className="h-fit lg:sticky lg:top-4">
          <div className="pt-4">
            <RuedaRuleta casillas={c.premios.length ? c.premios : [{ texto: "—", color: "#ddd" }]} rotar={rot} tam={300} />
          </div>
          <div className="mt-4 grid justify-items-center gap-2">
            <Btn variant="ghost" onClick={girarPrueba} disabled={suma <= 0}><RotateCw size={16} />Girar de prueba</Btn>
            <p className="h-5 text-[13px] font-semibold">{prueba && `Cayó: ${prueba}`}</p>
            <small className="text-center text-neutral-500">Prueba con lo que tienes en pantalla (sin guardar). No entrega premios ni cuenta como giro.</small>
          </div>
        </Card>
      </div>
    </Page>
  );
}
