import { requireAdmin } from "@/lib/guard";
import { ajustesPanel, getAjustes, saveAjustes } from "@/lib/store";
import { urlSitio } from "@/lib/sitio";
import { limpiarPoliticas } from "@/lib/politicas";
import type { Ajustes } from "@/lib/types";
import { limpiarPortada } from "@/lib/portada";
import { limpiarGuiaTalla } from "@/lib/guiaTalla";
import { limpiarGeneros } from "@/lib/genero";
import { limpiarRedes } from "@/lib/redes";
import { limpiarMascota } from "@/lib/mascota";
import { limpiarTemporada } from "@/lib/temporada";
import { limpiarDomicilios } from "@/lib/domicilios";
import { limpiarSeo } from "@/lib/seo";
import { OPCIONES_AUTO } from "@/lib/autoScan";
import { limpiarRuleta } from "@/lib/ruleta";

export const dynamic = "force-dynamic";

const EDITABLE: (keyof Ajustes)[] = ["nombre", "eslogan", "heroTitulo", "whatsapp", "whatsappVisible", "instagram", "redes", "logoTam", "politicas", "mostrarStock", "envioGratisDesde",
  "colorPrincipal", "colorFondo", "ocultos", "beneficios", "tablaTallas", "urlTienda", "urlTienda2", "fuente1Activa", "fuente2Activa", "descuentoMayorista2", "descuentoMayorista",
  "minimoMayorista", "reglasPrecio", "preciosProducto", "politicaPromo", "redondeo", "costoEnvio", "cobroEnvio", "openaiKey", "openaiModeloImagen", "openaiModeloTexto", "portada", "autoEscaneo", "guiaTalla", "generos", "mascota", "seo", "temporada", "domicilios", "ruleta"];

export async function GET() {
  const deny = await requireAdmin(); if (deny) return deny;
  return Response.json({ ...ajustesPanel(await getAjustes()), sitio: await urlSitio() });
}

export async function POST(req: Request) {
  const deny = await requireAdmin(); if (deny) return deny;
  const body = await req.json();
  const patch: Record<string, unknown> = {};
  for (const k of EDITABLE) if (k in body) patch[k] = body[k];
  if (patch.openaiKey === "" || patch.openaiKey == null) delete patch.openaiKey; // vacío = no cambiar
  if ("portada" in patch) patch.portada = limpiarPortada(patch.portada);
  if ("seo" in patch) patch.seo = limpiarSeo(patch.seo);
  if ("mascota" in patch) patch.mascota = limpiarMascota(patch.mascota);
  if ("temporada" in patch) patch.temporada = limpiarTemporada(patch.temporada);
  if ("domicilios" in patch) patch.domicilios = limpiarDomicilios(patch.domicilios);
  if ("ruleta" in patch) patch.ruleta = limpiarRuleta(patch.ruleta);
  if ("redes" in patch) patch.redes = limpiarRedes(patch.redes);
  // Instagram se guarda como usuario (sale como @usuario en recibos y promos), aunque peguen el link
  if (typeof patch.instagram === "string") patch.instagram = patch.instagram.trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/^@/, "").split(/[/?#]/)[0].replace(/[^\w.]/g, "").slice(0, 30);
  if ("envioGratisDesde" in patch) patch.envioGratisDesde = Math.min(Math.max(Math.round(Number(patch.envioGratisDesde)) || 0, 0), 50);
  if ("mostrarStock" in patch) patch.mostrarStock = ["siempre", "pocas", "nunca"].includes(String(patch.mostrarStock)) ? patch.mostrarStock : "siempre";
  if ("politicas" in patch) patch.politicas = limpiarPoliticas(patch.politicas);
  if ("logoTam" in patch) patch.logoTam = Math.min(Math.max(Math.round(Number(patch.logoTam)) || 48, 28), 90);
  if ("generos" in patch) patch.generos = limpiarGeneros(patch.generos);
  if ("guiaTalla" in patch) patch.guiaTalla = limpiarGuiaTalla(patch.guiaTalla);
  if ("autoEscaneo" in patch) patch.autoEscaneo = OPCIONES_AUTO.includes(Number(patch.autoEscaneo)) ? Number(patch.autoEscaneo) : 6;
  if (body.borrarOpenaiKey) patch.openaiKey = "";
  for (const k of ["fuente1Activa", "fuente2Activa"] as const) if (k in patch) patch[k] = patch[k] === true;
  if ("descuentoMayorista2" in patch) patch.descuentoMayorista2 = Math.min(Math.max(Number(patch.descuentoMayorista2) || 0, 0), 90);
  for (const k of ["urlTienda", "urlTienda2"] as const) if (k in patch) patch[k] = String(patch[k] ?? "").trim().slice(0, 200);
  if (typeof patch.whatsapp === "string") {
    let w = patch.whatsapp.replace(/\D/g, "");
    if (w.length === 10) w = "57" + w;
    patch.whatsapp = w;
  }
  return Response.json({ ...ajustesPanel(await saveAjustes(patch as Partial<Ajustes>)), sitio: await urlSitio() });
}
