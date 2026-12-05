"use client";
import { KeyRound, Save } from "lucide-react";
import { useEffect, useState } from "react";
import { useAdmin } from "@/components/admin/AdminData";
import { Btn, Card, Field, inputCls, Page, Pill } from "@/components/admin/ui";
import { ZonasDomicilio } from "@/components/admin/ZonasDomicilio";

export default function Ajustes() {
  const { A, save, toast } = useAdmin();
  const [f, setF] = useState({ descuentoMayorista: 15, minimoMayorista: 6, costoEnvio: 0, cobroEnvio: 0, openaiModeloImagen: "", openaiModeloTexto: "" });
  const [key, setKey] = useState("");
  useEffect(() => {
    if (A) setF({ descuentoMayorista: A.descuentoMayorista, minimoMayorista: A.minimoMayorista, costoEnvio: A.costoEnvio, cobroEnvio: A.cobroEnvio, openaiModeloImagen: A.openaiModeloImagen, openaiModeloTexto: A.openaiModeloTexto });
  }, [A]);
  if (!A) return null;
  const num = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: +e.target.value });

  return (
    <Page title="Ajustes" sub="Datos privados de tu negocio. Nada de esto se muestra al cliente."
      actions={<Btn variant="green" onClick={async () => { try { await save({ ...f, ...(key ? { openaiKey: key } : {}) }); setKey(""); toast("Ajustes guardados ✔"); } catch (e) { toast((e as Error).message, "err"); } }}><Save size={16} />Guardar</Btn>}>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="💼 Compra mayorista">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Descuento mayorista (%)"><input type="number" className={inputCls} value={f.descuentoMayorista} onChange={num("descuentoMayorista")} /></Field>
            <Field label="Desde cuántos pares"><input type="number" className={inputCls} value={f.minimoMayorista} onChange={num("minimoMayorista")} /></Field>
          </div>
        </Card>
        <Card title="🚚 Envío (valores por defecto de la calculadora)">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Lo que te cuesta enviar"><input type="number" step={1000} className={inputCls} value={f.costoEnvio} onChange={num("costoEnvio")} /></Field>
            <Field label="Lo que le cobras al cliente"><input type="number" step={1000} className={inputCls} value={f.cobroEnvio} onChange={num("cobroEnvio")} /></Field>
          </div>
        </Card>
        <ZonasDomicilio />
        <Card title={<><KeyRound size={17} />Inteligencia artificial (OpenAI)</>} right={A.openaiConfigurada ? <Pill tone="green">Conectada {A.openaiKeyFinal}</Pill> : <Pill tone="red">Sin configurar</Pill>} className="lg:col-span-2">
          {A.openaiDesdeEnv ? (
            <p className="text-sm text-neutral-600">La llave viene del archivo <code className="rounded bg-neutral-100 px-1">.env</code> (OPENAI_API_KEY). Para cambiarla edita ese archivo y reinicia.</p>
          ) : (
            <Field label="Llave de API" hint="se guarda solo en tu servidor; nunca llega al navegador del cliente">
              <div className="flex gap-2">
                <input type="password" autoComplete="off" className={inputCls} value={key} onChange={(e) => setKey(e.target.value)} placeholder={A.openaiConfigurada ? "•••••••• (deja vacío para no cambiarla)" : "sk-..."} />
                {A.openaiConfigurada && <Btn variant="ghost" onClick={async () => { await save({ borrarOpenaiKey: true }); toast("Llave borrada"); }}>Borrar</Btn>}
              </div>
            </Field>
          )}
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Modelo de imágenes"><input className={inputCls} value={f.openaiModeloImagen} onChange={(e) => setF({ ...f, openaiModeloImagen: e.target.value })} placeholder="gpt-image-1" /></Field>
            <Field label="Modelo de textos"><input className={inputCls} value={f.openaiModeloTexto} onChange={(e) => setF({ ...f, openaiModeloTexto: e.target.value })} placeholder="gpt-4.1-mini" /></Field>
          </div>
          <p className="mt-3 text-xs text-neutral-500">Cada imagen generada consume saldo de tu cuenta de OpenAI. La calidad &quot;media&quot; es un buen equilibrio entre costo y resultado.</p>
        </Card>
      </div>
    </Page>
  );
}
