import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import { getAjustes, getProductosPrivados, IMG_DIR, saveAjustes, saveProductosPrivados } from "./store";
import { detectarCambios, registrarCambios } from "./cambiosPrecio";
import type { EstadoEscaneo, ProductoPrivado, ResumenEscaneo } from "./types";

const UA = "Mozilla/5.0 (compatible; CatalogoTenis/2.0)";
const CONCURRENCY = 6;
const MAX_FOTOS = 6;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function get(url: string, tries = 3) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers: { "User-Agent": UA }, cache: "no-store" });
      if (r.ok) return r;
      if (r.status === 404) return null;
    } catch {}
    await sleep(800 * (i + 1));
  }
  return null;
}
const getText = async (u: string) => { const r = await get(u); return r ? r.text() : null; };

async function pool<T, R>(items: T[], n: number, fn: (x: T) => Promise<R>, tick?: (d: number, t: number) => void) {
  const out: R[] = new Array(items.length);
  let i = 0, done = 0;
  await Promise.all(Array.from({ length: n }, async () => {
    while (i < items.length) {
      const k = i++;
      out[k] = await fn(items[k]);
      tick?.(++done, items.length);
    }
  }));
  return out;
}

const decode = (s: string) => (s || "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'")
  .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ");
const slugify = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
  .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// Categorías que no son marcas (PROMO, Importado...): la marca se deduce por el nombre
const BRAND_RULES: [RegExp, string][] = [
  [/diesel|diésel/i, "Diesel"], [/hugo\s*boss/i, "Hugo Boss"], [/golden goose/i, "Golden Goose"],
  [/blazer|jordan|dunk|air\s*force|af1|nike|sacai|vomero|cortez|[po]-?6000|air max/i, "Nike"],
  [/samba|forum|gazelle|campus|superstar|super star|sl\s*72|spezial|adidas|bad bunny/i, "Adidas"],
  [/^on\b|\bon (cloud|blanco|negro|beige)/i, "On"], [/tiger|onitsuka/i, "Onitsuka Tiger"],
  [/salom[oó]n/i, "Salomon"], [/reebok/i, "Reebok"], [/mc ?queen/i, "McQueen"],
  [/new balance|\b(530|550|9060|2002r?|1906r?|327|574)\b/i, "New Balance"],
  [/puma|speedcat|palermo/i, "Puma"], [/veja/i, "Veja"],
];
const BRAND_FIX: Record<string, string> = { "tiger onitsuka": "Onitsuka Tiger", "new balance": "New Balance", mcqueen: "McQueen", on: "On" };
function normalizeBrand(cat: string, name: string) {
  const key = cat.toLowerCase();
  if (BRAND_FIX[key]) return BRAND_FIX[key];
  if (!cat || ["promo", "importado", "catálogo", "catalogo", "ofertas", "otros"].includes(key)) {
    return BRAND_RULES.find(([re]) => re.test(name))?.[1] || "Otras marcas";
  }
  return cat.charAt(0).toUpperCase() + cat.slice(1).toLowerCase();
}

type Parsed = ProductoPrivado & { fuentes: string[] };

/* eslint-disable @typescript-eslint/no-explicit-any */
function parseProduct(html: string, rel: string, store: string): Parsed {
  let ld: any[] = [];
  try { ld = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1]); } catch {}
  ld = Array.isArray(ld) ? ld : [ld];
  const prod = ld.find((x) => x?.["@type"] === "Product") || {};
  const crumbs: string[] = (ld.find((x) => x?.["@type"] === "BreadcrumbList")?.itemListElement || [])
    .map((e: any) => e.item?.name).filter(Boolean);
  const mid = crumbs.slice(2, -1);
  const nombre = decode(prod.name || rel.slice(1)).trim();

  let variants: any[] = [];
  try { variants = JSON.parse(html.match(/<script type="application\/json" class="product-json"[^>]*>([\s\S]*?)<\/script>/)![1]); } catch {}
  const tallas = variants.map((v) => {
    const price = Number(v.price) || 0, discount = Number(v.discount) || 0;
    return {
      talla: (v.values || []).map((x: any) => x.value?.name).join(" / "),
      stock: v.variant?.stock_unlimited ? 99 : (v.variant?.stock ?? 0),
      precio: Math.round(price - discount),
      precioAntes: discount > 0 ? Math.round(price) : null,
    };
  }).filter((s) => s.talla);

  let precio = 0, precioAntes: number | null = null;
  try {
    const p = JSON.parse(html.match(/class="product-price-json">([\s\S]*?)<\/script>/)![1]).info.product;
    precio = Math.round(p.price - (p.discount || 0));
    if (p.discount > 0) precioAntes = Math.round(p.price);
  } catch { precio = Number(prod.offers?.price || prod.offers?.lowPrice || 0); }
  const conStock = tallas.filter((t) => t.stock > 0);
  if (conStock.length) {
    const min = conStock.reduce((a, b) => (b.precio < a.precio ? b : a));
    precio = min.precio; precioAntes = min.precioAntes;
  }

  const gStart = html.indexOf("product-gallery__slide");
  // La galería termina donde empieza la info del producto (o las miniaturas). Nunca leer hasta el final:
  // abajo están los "productos relacionados" con fotos de OTROS tenis.
  const fin = ["product-gallery__thumb", "product-page__info", "product-block"]
    .map((m) => html.indexOf(m, gStart + 1)).filter((i) => i > gStart);
  const gEnd = fin.length ? Math.min(...fin) : gStart + 15000;
  const gal = gStart > 0 ? html.slice(gStart, gEnd) : "";
  let ids = [...new Set([...gal.matchAll(/jumpseller\.com\/[^/]+\/image\/(\d+)\//g)].map((m) => m[1]))];
  if (!ids.length && prod.image) { const m = String(prod.image).match(/image\/(\d+)\//); if (m) ids = [m[1]]; }
  const slug = new URL(store).hostname.split(".")[0];

  return {
    id: slugify(rel.slice(1)),
    nombre,
    marca: normalizeBrand(decode(mid[0] || "").trim(), nombre),
    modelo: decode(mid[1] || "").trim(),
    descripcion: decode(prod.description || "").trim(),
    precio, precioAntes, tallas,
    disponible: tallas.length ? conStock.length > 0 : /InStock/i.test(prod.offers?.availability || ""),
    imagenes: [],
    fuentes: ids.slice(0, MAX_FOTOS).map((id, i) => `https://cdnx.jumpseller.com/${slug}/image/${id}/thumb/${i ? "640/853" : "800/1067"}`),
    url: store + rel,
  };
}

async function downloadPhotos(p: Parsed) {
  const out: string[] = [];
  for (let i = 0; i < p.fuentes.length; i++) {
    const imgId = p.fuentes[i].match(/image\/(\d+)\//)![1];
    const file = `${p.id}-${imgId}${i ? "" : "-m"}.webp`;
    const dest = path.join(IMG_DIR, file);
    // Versión HD (1600 px) para el zoom: <foto>-z.webp
    const zDest = dest.replace(/\.webp$/, "-z.webp");
    try { await fs.access(zDest); } catch {
      const z = await get(p.fuentes[i].replace(/thumb\/\d+\/\d+/, "thumb/1600/2133"));
      if (z) await fs.writeFile(zDest, Buffer.from(await z.arrayBuffer())).catch(() => {});
    }
    try { await fs.access(dest); out.push(`/media/img/${file}`); continue; } catch {}
    const r = await get(p.fuentes[i]);
    if (!r) continue;
    await fs.writeFile(dest, Buffer.from(await r.arrayBuffer()));
    out.push(`/media/img/${file}`);
  }
  return out;
}

// ---------- Estado global (sobrevive a recargas en dev) ----------
const g = globalThis as unknown as { __scan?: EstadoEscaneo; __scanListeners?: Set<(s: EstadoEscaneo) => void> };
g.__scan ||= { corriendo: false, log: [], etapa: "", hecho: 0, total: 0, resultado: null, error: null };
g.__scanListeners ||= new Set();
export const scanState = () => g.__scan!;
export function onScan(fn: (s: EstadoEscaneo) => void) { g.__scanListeners!.add(fn); return () => g.__scanListeners!.delete(fn); }
let lastEmit = 0;
function emit(force = false) {
  if (!force && Date.now() - lastEmit < 150) return;
  lastEmit = Date.now();
  g.__scanListeners!.forEach((f) => f(g.__scan!));
}

export function startScan(storeUrl: string) {
  if (g.__scan!.corriendo) return false;
  g.__scan = { corriendo: true, log: [], etapa: "catalogo", hecho: 0, total: 0, resultado: null, error: null };
  emit(true);
  run(storeUrl)
    .then(async (r) => { g.__scan!.resultado = r; await saveAjustes({ urlTienda: storeUrl, ultimoEscaneo: r }); })
    .catch((e) => { g.__scan!.error = e.message; g.__scan!.log.push("❌ " + e.message); })
    .finally(() => { g.__scan!.corriendo = false; emit(true); });
  return true;
}

async function run(storeUrl: string): Promise<ResumenEscaneo> {
  const S = g.__scan!;
  const log = (m: string) => { S.log.push(m); emit(true); };
  const prog = (etapa: string) => (d: number, t: number) => { S.etapa = etapa; S.hecho = d; S.total = t; emit(d === t); };
  const store = new URL(/^https?:\/\//.test(storeUrl) ? storeUrl : "https://" + storeUrl).origin;
  log(`Escaneando ${store}`);
  await fs.mkdir(IMG_DIR, { recursive: true });

  const urls = new Set<string>();
  for (let page = 1; page < 300; page++) {
    const html = await getText(`${store}/catalogo?page=${page}`);
    if (!html) break;
    const found = [...html.matchAll(/href="(\/[^"?#]+)"\s+class="product-block__anchor"/g)].map((m) => m[1]);
    const before = urls.size;
    found.forEach((u) => urls.add(u));
    log(`Página ${page}: ${found.length} productos`);
    if (!found.length || urls.size === before) break;
  }
  const rels = [...urls];
  if (!rels.length) throw new Error("No encontré productos. ¿Es una tienda Jumpseller con /catalogo?");
  log(`${rels.length} productos encontrados. Leyendo tallas, stock y precios…`);

  const products = (await pool(rels, CONCURRENCY, async (rel) => {
    const html = await getText(store + rel);
    if (!html) return null;
    try { return parseProduct(html, rel, store); } catch (e) { log(`Error en ${rel}: ${(e as Error).message}`); return null; }
  }, prog("productos"))).filter(Boolean) as Parsed[];

  log("Descargando fotos nuevas…");
  await pool(products, CONCURRENCY, async (p) => { p.imagenes = await downloadPhotos(p); }, prog("fotos"));

  const keep = new Set(products.flatMap((p) => p.imagenes.map((x) => path.basename(x))));
  let removed = 0;
  for (const f of await fs.readdir(IMG_DIR)) if (!keep.has(f) && !keep.has(f.replace(/-z\.webp$/, ".webp"))) { await fs.unlink(path.join(IMG_DIR, f)); removed++; }

  const fecha = new Date().toISOString();
  const nuevos = products.map(({ fuentes: _f, ...p }) => p);
  // Cambios de precio respecto al escaneo anterior (para avisarte y que revises tus precios)
  let cambios: ReturnType<typeof detectarCambios> = [];
  try { cambios = detectarCambios((await getProductosPrivados()).productos, nuevos, await getAjustes()); } catch {}
  await saveProductosPrivados({ tienda: store, actualizado: fecha, productos: nuevos });
  if (cambios.length) { log(`🏷️ ${cambios.length} cambios de precio en la tienda (revísalos en Precios y promos)`); await registrarCambios(cambios).catch(() => {}); }
  const r = { total: products.length, conStock: products.filter((p) => p.disponible).length,
    enPromo: products.filter((p) => p.precioAntes).length, fotosBorradas: removed, fecha };
  log(`✅ Listo: ${r.total} productos, ${r.conStock} con stock, ${r.enPromo} en promoción.`);
  return r;
}
