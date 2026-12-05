import "server-only";
import { escribirSeguro } from "./archivo";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { DATA_DIR, getAjustes, getCatalogoPublico, ajustesPublicos } from "./store";
import type { AjustesPublicos, Catalogo, CatalogoPublico, Producto, ProductoManual } from "./types";

// Catálogos de la tienda: Tenis (escaneado) + los que crees a mano (ropa, gorras…), cada uno con su WhatsApp
const FILE = path.join(DATA_DIR, "catalogos.json");
const PROD_DIR = path.join(DATA_DIR, "catalogos");
export const CAT_IMG_DIR = path.join(DATA_DIR, "cat");

export const TENIS: Catalogo = {
  id: "tenis", nombre: "Tenis", tipo: "tenis", activo: true, orden: 0, icono: "👟",
  whatsapp: "", whatsappVisible: "", titulo: "", eslogan: "", categorias: [], tallas: [], estilo: "urbano", color: "",
};
export const idCatalogoValido = (id: string) => /^[a-z0-9][a-z0-9-]{1,29}$/.test(id);
export const slug = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 30);

async function readJSON<T>(f: string, d: T): Promise<T> {
  try { return JSON.parse(await fs.readFile(f, "utf8")); } catch { return d; }
}

const txt = (v: unknown, max: number) => String(v ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max);
const lista = (v: unknown, max: number, len = 30) =>
  [...new Set((Array.isArray(v) ? v : []).map((x) => txt(x, len)).filter(Boolean))].slice(0, max);

/** Limpia lo que llega del panel. Nunca cambia el id ni el tipo. */
export function limpiarCatalogo(c: Partial<Catalogo>, base: Catalogo): Catalogo {
  let w = txt(c.whatsapp ?? base.whatsapp, 20).replace(/\D/g, "");
  if (w.length === 10) w = "57" + w;
  return {
    ...base,
    nombre: txt(c.nombre ?? base.nombre, 30) || base.nombre,
    activo: typeof c.activo === "boolean" ? c.activo : base.activo,
    orden: Number.isFinite(Number(c.orden)) ? Number(c.orden) : base.orden,
    icono: txt(c.icono ?? base.icono, 8) || "🛍️",
    whatsapp: w,
    whatsappVisible: txt(c.whatsappVisible ?? base.whatsappVisible, 25) || (w ? w.replace(/^57/, "").replace(/(\d{3})(\d{3})(\d+)/, "$1 $2 $3") : ""),
    titulo: txt(c.titulo ?? base.titulo, 60),
    eslogan: txt(c.eslogan ?? base.eslogan, 120),
    categorias: c.categorias ? lista(c.categorias, 40) : base.categorias,
    tallas: c.tallas ? lista(c.tallas, 30, 12) : base.tallas,
    estilo: (["moda", "urbano", "minimal"] as const).includes(c.estilo as never) ? c.estilo! : base.estilo,
    logo: c.logo === "" ? "" : typeof c.logo === "string" && c.logo.startsWith(`/media/cat/${base.id}/`) && /^[\w./-]+$/.test(c.logo) ? c.logo : base.logo || "",
    color: /^#[0-9a-f]{6}$/i.test(String(c.color ?? "")) ? String(c.color) : c.color === "" ? "" : base.color,
  };
}

export async function getCatalogos(): Promise<Catalogo[]> {
  const d = await readJSON<{ catalogos?: Catalogo[] }>(FILE, {});
  const l = (d.catalogos || []).filter((c) => c && idCatalogoValido(c.id));
  // Tenis siempre existe (aunque esté apagado)
  const t = l.find((c) => c.id === "tenis");
  const todos = [t ? { ...TENIS, ...t, tipo: "tenis" as const } : TENIS, ...l.filter((c) => c.id !== "tenis").map((c) => ({ ...TENIS, ...c, tipo: "manual" as const }))];
  return todos.sort((a, b) => a.orden - b.orden || a.nombre.localeCompare(b.nombre));
}
export async function saveCatalogos(l: Catalogo[]) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await escribirSeguro(FILE, JSON.stringify({ catalogos: l }, null, 2));
}
export async function getCatalogo(id: string) { return (await getCatalogos()).find((c) => c.id === id) || null; }

export const catalogoPublico = (c: Catalogo): CatalogoPublico =>
  ({ id: c.id, nombre: c.nombre, tipo: c.tipo, icono: c.icono, titulo: c.titulo, eslogan: c.eslogan, categorias: c.categorias, tallas: c.tallas, estilo: c.estilo, color: c.color });

// ---------- Productos de catálogos manuales ----------
export async function getProductosManual(cat: string): Promise<ProductoManual[]> {
  if (!idCatalogoValido(cat)) return [];
  return readJSON<ProductoManual[]>(path.join(PROD_DIR, cat + ".json"), []);
}
export async function saveProductosManual(cat: string, l: ProductoManual[]) {
  await fs.mkdir(PROD_DIR, { recursive: true });
  await escribirSeguro(path.join(PROD_DIR, cat + ".json"), JSON.stringify(l, null, 1));
}
export const nuevoIdProducto = () => crypto.randomBytes(5).toString("hex");

/** Producto manual → formato del catálogo público (el mismo que usan los tenis) */
export function aPublico(p: ProductoManual): Producto {
  const tallas = (p.tallas.length ? p.tallas : [{ talla: "Única", stock: 1 }]).map((t) => ({ talla: t.talla, stock: t.stock, precio: p.precio, precioAntes: p.precioAntes }));
  return {
    id: p.id, nombre: p.nombre, marca: p.marca || "", modelo: p.categoria, categoria: p.categoria, descripcion: p.descripcion,
    precio: p.precio, precioAntes: p.precioAntes, tallas, imagenes: p.imagenes,
    disponible: tallas.some((t) => t.stock > 0),
    ...(p.genero ? { genero: p.genero } : {}),
  };
}

export type Tienda = { ajustes: AjustesPublicos; productos: Producto[]; catalogo: CatalogoPublico; catalogos: CatalogoPublico[] };

/** Todo lo que necesita la tienda pública para mostrar UN catálogo. null si no existe o está apagado. */
export async function getTienda(id: string): Promise<Tienda | null> {
  const todos = await getCatalogos();
  const activos = todos.filter((c) => c.activo);
  const c = activos.find((x) => x.id === id);
  if (!c) return null;
  let ajustes: AjustesPublicos, productos: Producto[];
  if (c.tipo === "tenis") ({ ajustes, productos } = await getCatalogoPublico());
  else {
    ajustes = ajustesPublicos(await getAjustes());
    productos = (await getProductosManual(c.id)).filter((p) => p.activo).sort((a, b) => b.creado.localeCompare(a.creado)).map(aPublico);
  }
  // El WhatsApp y el color de ESTE catálogo reemplazan los generales
  if (c.whatsapp) ajustes = { ...ajustes, whatsapp: c.whatsapp, whatsappVisible: c.whatsappVisible || c.whatsapp };
  if (c.color) ajustes = { ...ajustes, colorPrincipal: c.color };
  return { ajustes, productos, catalogo: catalogoPublico(c), catalogos: activos.map(catalogoPublico) };
}
/** El primer catálogo activo (para la página de inicio) */
export async function catalogoInicial() { return (await getCatalogos()).find((c) => c.activo)?.id || null; }
