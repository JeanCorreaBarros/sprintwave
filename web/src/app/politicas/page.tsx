import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import { PoliticasVista } from "@/components/catalog/PoliticasVista";
import { POLITICAS_DEFAULT } from "@/lib/politicas";
import { getAjustes } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const a = await getAjustes();
  const p = { ...POLITICAS_DEFAULT, ...a.politicas };
  return {
    title: `Políticas y condiciones · ${a.nombre}`,
    description: `Entregas de ${p.diasMin} a ${p.diasMax} días hábiles, pagos, envíos, cambios, garantía y privacidad en ${a.nombre}.`,
    alternates: { canonical: "/politicas" },
  };
}

export default async function PoliticasPage() {
  const a = await getAjustes();
  const p = { ...POLITICAS_DEFAULT, ...a.politicas };
  if (!p.activo) notFound();
  const style = { "--ink": a.colorPrincipal || "#111", "--bg": a.colorFondo || "#f3f0ea" } as CSSProperties;
  return (
    <main style={style} className="min-h-dvh bg-bg text-ink">
      <PoliticasVista p={p} tienda={a.nombre} whatsapp={a.whatsapp} logo={a.logo} />
    </main>
  );
}
