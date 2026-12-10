import "server-only";
import { conCandado, escribirSeguro } from "./archivo";
import fs from "node:fs/promises";
import path from "node:path";
import type { Ajustes, AjustesPublicos, Fuente, Producto, ProductoPrivado } from "./types";
import { PORTADA_DEFAULT } from "./portada";
import { GUIA_TALLA_DEFAULT } from "./guiaTalla";
import { generoAuto } from "./genero";
import { MASCOTA_DEFAULT } from "./mascota";
import { TEMPORADA_DEFAULT } from "./temporada";
import { DOMICILIOS_DEFAULT } from "./domicilios";
import { SEO_DEFAULT } from "./seo";
import { POLITICAS_DEFAULT } from "./politicas";
import { aplicarPrecios, PRECIOS_DEFAULT } from "./pricing";
import { uno1Publicos } from "./uno1";
import { ruletaPublica } from "./ruleta";

/** Carpeta de datos: en Docker es /app/data (volumen); en desarrollo, ../data */
export const DATA_DIR = process.env.DATA_DIR || path.resolve(process.cwd(), "..", "data");
export const IMG_DIR = path.join(DATA_DIR, "img");
/** fotos de la segunda tienda (cada tienda limpia solo su carpeta) */
export const IMG_DIR2 = path.join(DATA_DIR, "img2");
export const imgDir = (f: Fuente) => (f === "t2" ? IMG_DIR2 : IMG_DIR);
export const AI_DIR = path.join(DATA_DIR, "ai");
const AJUSTES = path.join(DATA_DIR, "ajustes.json");
const PRODUCTOS = path.join(DATA_DIR, "productos-privado.json");
const PRODUCTOS2 = path.join(DATA_DIR, "productos-privado-2.json");
const archivoFuente = (f: Fuente) => (f === "t2" ? PRODUCTOS2 : PRODUCTOS);
/** ¿Se muestran en la tienda los productos de esta fuente? */
// la tienda 2 empieza apagada: primero la revisas (productos y precios) y luego la prendes
export const fuenteActiva = (a: Pick<Ajustes, "fuente1Activa" | "fuente2Activa">, f: Fuente) => (f === "t2" ? a.fuente2Activa === true : a.fuente1Activa !== false);

export const DEFAULTS: Ajustes = {
  ...PRECIOS_DEFAULT,
  urlTienda: "",
  autoEscaneo: 6,
  nombre: "LUXE STEP",
  eslogan: "Estilo. Comodidad. Entrega.",
  heroTitulo: "PISA\nCON ESTILO.",
  portada: PORTADA_DEFAULT,
  whatsapp: "573017940950",
  whatsappVisible: "301 794 0950",
  instagram: "",
  redes: {},
  logo: "",
  logoTam: 48,
  politicas: POLITICAS_DEFAULT,
  mostrarStock: "siempre",
  envioGratisDesde: 3,
  colorPrincipal: "#111111",
  colorFondo: "#f3f0ea",
  descuentoMayorista: 15,
  minimoMayorista: 6,
  costoEnvio: 15000,
  cobroEnvio: 0,
  openaiKey: "",
  openaiModeloImagen: "gpt-image-1",
  openaiModeloTexto: "gpt-4.1-mini",
  ocultos: [],
  beneficios: [
    { icono: "ruler", titulo: "Asesoría de talla", texto: "Te ayudamos a elegir tu talla exacta por WhatsApp." },
    { icono: "camera", titulo: "Fotos reales", texto: "Lo que ves es lo que recibes." },
    { icono: "chat", titulo: "Pedido fácil", texto: "Eliges, nos escribes y listo." },
  ],
  tablaTallas: [["33", 22.5], ["34", 23], ["35", 23.5], ["36", 24], ["37", 24.5], ["38", 25],
    ["39", 26], ["40", 26.5], ["41", 27.5], ["42", 28.5], ["43", 29.5]],
  guiaTalla: GUIA_TALLA_DEFAULT,
  mascota: MASCOTA_DEFAULT,
  temporada: TEMPORADA_DEFAULT,
  domicilios: DOMICILIOS_DEFAULT,
  seo: SEO_DEFAULT,
  generos: {},
  uno1Activo: true,
};

const PUBLIC_KEYS: (keyof AjustesPublicos)[] = ["nombre", "eslogan", "heroTitulo", "whatsapp", "whatsappVisible",
  "instagram", "redes", "logo", "logoTam", "politicas", "mostrarStock", "envioGratisDesde", "colorPrincipal", "colorFondo", "ocultos", "beneficios", "tablaTallas", "portada", "guiaTalla", "mascota", "seo", "temporada"];

async function readJSON<T>(f: string, d: T): Promise<T> {
  try { return JSON.parse(await fs.readFile(f, "utf8")); } catch { return d; }
}

export async function getAjustes(): Promise<Ajustes> {
  const a = { ...DEFAULTS, ...(await readJSON<Partial<Ajustes>>(AJUSTES, {})) };
  return { ...a, guiaTalla: { ...GUIA_TALLA_DEFAULT, ...a.guiaTalla }, mascota: { ...MASCOTA_DEFAULT, ...a.mascota }, seo: { ...SEO_DEFAULT, ...a.seo }, politicas: { ...POLITICAS_DEFAULT, ...a.politicas } };
}
export function saveAjustes(patch: Partial<Ajustes>): Promise<Ajustes> {
  // un guardado a la vez: dos cambios al mismo tiempo no se pisan
  return conCandado("ajustes", async () => {
    const a = { ...(await getAjustes()), ...patch };
    await fs.mkdir(DATA_DIR, { recursive: true });
    await escribirSeguro(AJUSTES, JSON.stringify(a, null, 2));
    return a;
  });
}
/** Lo único de los ajustes que llega al navegador del cliente */
export function ajustesPublicos(a: Ajustes): AjustesPublicos {
  return { ...Object.fromEntries(PUBLIC_KEYS.map((k) => [k, a[k]])), ruletaPublica: ruletaPublica(a.ruleta) } as AjustesPublicos;
}
/** Ajustes para el panel: la llave de OpenAI va enmascarada */
export function ajustesPanel(a: Ajustes) {
  const key = process.env.OPENAI_API_KEY || a.openaiKey;
  return { ...a, openaiKey: "", openaiConfigurada: !!key, openaiDesdeEnv: !!process.env.OPENAI_API_KEY,
    openaiKeyFinal: key ? `••••${key.slice(-4)}` : "" };
}
export async function openaiKey() {
  return process.env.OPENAI_API_KEY || (await getAjustes()).openaiKey;
}

const toMedia = (p: string) => (p.startsWith("/media/") ? p : "/media/" + p.replace(/^\/+/, ""));

async function leerFuente(f: Fuente) {
  const d = await readJSON<{ actualizado?: string; tienda?: string; productos?: ProductoPrivado[] }>(archivoFuente(f), {});
  return {
    actualizado: d.actualizado || null,
    tienda: d.tienda || "",
    productos: (d.productos || []).map((p) => ({ ...p, imagenes: (p.imagenes || []).map(toMedia), ...(f === "t2" ? { fuente: "t2" as const } : {}) })),
  };
}
/** Productos de las tiendas proveedoras (privado: trae el link). Sin "fuente", los de las dos tiendas juntos */
export async function getProductosPrivados(fuente?: Fuente): Promise<{ actualizado: string | null; tienda: string; productos: ProductoPrivado[] }> {
  if (fuente) return leerFuente(fuente);
  const [a, b] = await Promise.all([leerFuente("t1"), leerFuente("t2")]);
  const fechas = [a.actualizado, b.actualizado].filter(Boolean) as string[];
  return { actualizado: fechas.sort().pop() || null, tienda: a.tienda, productos: [...a.productos, ...b.productos] };
}
export async function saveProductosPrivados(data: { actualizado: string; tienda: string; productos: ProductoPrivado[] }, fuente: Fuente = "t1") {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await escribirSeguro(archivoFuente(fuente), JSON.stringify(data));
}
/** Catálogo público: SIN link del proveedor y sin los productos ocultos */
export async function getCatalogoPublico(): Promise<{ ajustes: AjustesPublicos; productos: Producto[]; actualizado: string | null }> {
  const [a, d] = await Promise.all([getAjustes(), getProductosPrivados()]);
  const ocultos = new Set(a.ocultos);
  // solo las tiendas prendidas; ni el link ni la tienda de origen salen al navegador
  const productos = d.productos.filter((p) => !ocultos.has(p.id) && fuenteActiva(a, p.fuente || "t1")).map((p) => {
    // Tus precios de venta (las reglas pueden ser por tienda); el desglose, el link y la tienda de origen NO salen al navegador
    const { desglose: _d, url: _url, fuente: _f, ...conPrecio } = aplicarPrecios(p, a);
    return { ...conPrecio, genero: a.generos?.[p.id] || generoAuto(p) };
  });
  // + los productos 1.1 (si el filtro está prendido); su costo de mayorista no sale de aquí
  const uno1 = (await uno1Publicos(a)).map((p) => ({ ...p, genero: a.generos?.[p.id] || p.genero }));
  return { ajustes: ajustesPublicos(a), productos: [...productos, ...uno1], actualizado: d.actualizado };
}
