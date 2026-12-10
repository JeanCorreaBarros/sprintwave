import "server-only";
import { escribirSeguro } from "./archivo";
import crypto from "node:crypto";
import { listPedidos } from "./pedidos";
import fs from "node:fs/promises";
import path from "node:path";
import { avisarVisitante } from "./adminPush";
import { DATA_DIR } from "./store";

/**
 * Analítica propia y liviana: quién está viendo el catálogo AHORA y desde dónde.
 * La IP y lo que hay en la bolsa solo se ven mientras la persona está conectada (en memoria, solo para el panel):
 * nunca se escriben a disco. Para contar visitantes únicos se usa un hash diario, sin IP. Sin cookies de rastreo.
 */
const DIR = path.join(DATA_DIR, "visitas");
const ACTIVO_MS = 70_000;

export type Geo = { ciudad: string; region: string; pais: string; cc: string; lat: number | null; lon: number | null };
export type ItemBolsa = { n: string; t: string; q: number };
export type Activo = Geo & { sid: string; ip: string; inicio: number; ultimo: number; pagina: string; producto: string | null; disp: string; origen: string; carrito: number; bolsa: ItemBolsa[]; actividad: string | null };
type Dia = { fecha: string; unicos: string[]; vistas: number; ciudades: Record<string, number>; paises: Record<string, number>; productos: Record<string, number>; origenes: Record<string, number>; disp: Record<string, number>; horas: number[]; pedidos: number };

type G = { activos: Map<string, Activo>; geo: Map<string, Geo & { t: number }>; dia: Dia | null; sucio: boolean; timer?: NodeJS.Timeout };
const g = globalThis as unknown as { __visitas?: G };
const S: G = (g.__visitas ??= { activos: new Map(), geo: new Map(), dia: null, sucio: false });

const hoy = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Bogota" });
const hora = () => +new Date().toLocaleString("en-US", { timeZone: "America/Bogota", hour: "numeric", hour12: false }) % 24;
const nuevoDia = (fecha: string): Dia => ({ fecha, unicos: [], vistas: 0, ciudades: {}, paises: {}, productos: {}, origenes: {}, disp: {}, horas: Array(24).fill(0), pedidos: 0 });
const inc = (o: Record<string, number>, k: string, n = 1) => { if (k) o[k] = (o[k] || 0) + n; };

async function diaActual() {
  const f = hoy();
  if (S.dia?.fecha === f) return S.dia;
  if (S.dia && S.sucio) await guardar();
  try { S.dia = JSON.parse(await fs.readFile(path.join(DIR, f + ".json"), "utf8")); } catch { S.dia = nuevoDia(f); }
  return S.dia!;
}
async function guardar() {
  if (!S.dia) return;
  await fs.mkdir(DIR, { recursive: true });
  await escribirSeguro(path.join(DIR, S.dia.fecha + ".json"), JSON.stringify(S.dia));
  S.sucio = false;
}
function programarGuardado() {
  S.sucio = true;
  if (!S.timer) S.timer = setTimeout(() => { S.timer = undefined; guardar().catch(() => {}); }, 15_000);
}

const privada = (ip: string) => !ip || ip === "::1" || /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|::ffff:127\.|fc|fd|fe80)/i.test(ip);
const dec = (s: string | null) => { try { return s ? decodeURIComponent(s) : ""; } catch { return s || ""; } };

/** Ubicación: primero cabeceras del hosting (Cloudflare / Vercel), si no, búsqueda por IP con caché */
async function ubicar(req: Request, ip: string): Promise<Geo> {
  const h = req.headers;
  const cc = h.get("cf-ipcountry") || h.get("x-vercel-ip-country");
  const city = h.get("cf-ipcity") || h.get("x-vercel-ip-city");
  if (cc && city) return { ciudad: dec(city), region: dec(h.get("cf-region") || h.get("x-vercel-ip-country-region")), pais: cc, cc, lat: +(h.get("cf-iplatitude") || h.get("x-vercel-ip-latitude") || "") || null, lon: +(h.get("cf-iplongitude") || h.get("x-vercel-ip-longitude") || "") || null };
  if (privada(ip)) return { ciudad: "Red local", region: "", pais: "Local", cc: "", lat: null, lon: null };
  const c = S.geo.get(ip);
  if (c && Date.now() - c.t < 864e5) return c;
  try {
    const r = await fetch(`https://ipwho.is/${encodeURIComponent(ip)}?fields=success,city,region,country,country_code,latitude,longitude`, { signal: AbortSignal.timeout(2500) });
    const j = await r.json();
    if (j.success) {
      const geo = { ciudad: j.city || "", region: j.region || "", pais: j.country || "", cc: j.country_code || "", lat: j.latitude ?? null, lon: j.longitude ?? null };
      if (S.geo.size > 5000) S.geo.clear();
      S.geo.set(ip, { ...geo, t: Date.now() });
      return geo;
    }
  } catch { /* sin conexión: desconocido */ }
  return { ciudad: "", region: "", pais: cc || "Desconocido", cc: cc || "", lat: null, lon: null };
}

function dispositivo(ua: string) {
  if (/bot|crawl|spider|preview|facebookexternalhit|whatsapp/i.test(ua)) return "bot";
  if (/ipad|tablet/i.test(ua)) return "Tablet";
  if (/mobi|android|iphone/i.test(ua)) return /iphone/i.test(ua) ? "iPhone" : "Android";
  return "Computador";
}
function origenDe(ref: string, host: string) {
  if (!ref) return "Directo";
  try {
    const u = new URL(ref);
    if (u.host === host) return "";
    const d = u.hostname.replace(/^www\.|^m\.|^l\./, "");
    if (/whatsapp|wa\.me/.test(d)) return "WhatsApp";
    if (/instagram/.test(d)) return "Instagram";
    if (/facebook|fb\./.test(d)) return "Facebook";
    if (/tiktok/.test(d)) return "TikTok";
    if (/google/.test(d)) return "Google";
    return d;
  } catch { return "Directo"; }
}

export async function registrarLatido(req: Request, body: { sid?: string; pagina?: string; producto?: string | null; ref?: string; carrito?: number; bolsa?: unknown; nueva?: boolean; actividad?: string | null }) {
  const sid = String(body.sid || "").slice(0, 40);
  if (!/^[\w-]{8,40}$/.test(sid)) return;
  const ua = req.headers.get("user-agent") || "";
  const disp = dispositivo(ua);
  if (disp === "bot") return;
  const ip = (req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for")?.split(",")[0] || req.headers.get("x-real-ip") || "").trim();
  const ahora = Date.now();
  let a = S.activos.get(sid);
  // tope de memoria: si alguien inunda con visitantes falsos, no se aceptan más nuevos
  if (!a && S.activos.size >= 3000) { for (const [k, v] of S.activos) if (ahora - v.ultimo > ACTIVO_MS) S.activos.delete(k); if (S.activos.size >= 3000) return; }
  const pagina = String(body.pagina || "inicio").slice(0, 40);
  const producto = body.producto ? String(body.producto).slice(0, 80) : null;
  const d = await diaActual();
  const antes = a ? { producto: a.producto, pagina: a.pagina } : null;
  if (!a) {
    const geo = await ubicar(req, ip);
    const host = req.headers.get("x-forwarded-host") || req.headers.get("host") || "";
    a = { ...geo, sid, ip: ip.slice(0, 45), inicio: ahora, ultimo: ahora, pagina, producto, disp, origen: origenDe(String(body.ref || ""), host) || "Directo", carrito: 0, bolsa: [], actividad: null };
    S.activos.set(sid, a);
    if (!/(?:^|;\s*)adm_session=/.test(req.headers.get("cookie") || ""))
      avisarVisitante(a.ciudad ? `${a.ciudad}${a.cc ? `, ${a.cc}` : ""}` : a.pais, () => S.activos.size);
    // visitante único del día (hash del sid + fecha, sin IP)
    const u = crypto.createHash("sha256").update(sid + d.fecha).digest("base64url").slice(0, 12);
    if (!d.unicos.includes(u)) {
      d.unicos.push(u);
      inc(d.ciudades, a.ciudad ? `${a.ciudad}${a.cc ? `, ${a.cc}` : ""}` : a.pais);
      inc(d.paises, a.pais); inc(d.disp, disp); inc(d.origenes, a.origen);
      d.horas[hora()]++;
    }
  }
  if (!antes || body.nueva || producto !== antes.producto || pagina !== antes.pagina) d.vistas++;
  if (producto && producto !== antes?.producto) inc(d.productos, producto);
  const bolsa: ItemBolsa[] = Array.isArray(body.bolsa)
    ? body.bolsa.slice(0, 12).map((x: { n?: unknown; t?: unknown; q?: unknown }) => ({ n: String(x?.n ?? "").slice(0, 50), t: String(x?.t ?? "").slice(0, 10), q: Math.max(0, Math.min(Number(x?.q) || 0, 99)) })).filter((x) => x.n && x.q)
    : [];
  if (ip) a.ip = ip.slice(0, 45);
  Object.assign(a, { bolsa, ultimo: ahora, pagina, producto, carrito: Math.max(0, Math.min(+(body.carrito || 0), 999)), actividad: body.actividad ? String(body.actividad).slice(0, 80) : null });
  programarGuardado();
}

export function salir(sid: string) { S.activos.delete(String(sid)); }
export async function contarPedido() { (await diaActual()).pedidos++; programarGuardado(); }

export async function resumenVivo() {
  const ahora = Date.now();
  for (const [k, v] of S.activos) if (ahora - v.ultimo > ACTIVO_MS) S.activos.delete(k);
  const activos = [...S.activos.values()].sort((a, b) => b.ultimo - a.ultimo);
  const d = await diaActual();
  // Pedidos por día: se cuentan de los pedidos que EXISTEN (si borras uno, deja de contar)
  const porDia: Record<string, number> = {};
  try {
    for (const p of await listPedidos()) {
      const f = new Date(p.fecha).toLocaleDateString("en-CA", { timeZone: "America/Bogota" });
      porDia[f] = (porDia[f] || 0) + 1;
    }
  } catch {}
  // últimos 7 días
  const semana: { fecha: string; unicos: number; vistas: number; pedidos: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const f = new Date(Date.now() - i * 864e5).toLocaleDateString("en-CA", { timeZone: "America/Bogota" });
    let x: Dia | null = f === d.fecha ? d : null;
    if (!x) { try { x = JSON.parse(await fs.readFile(path.join(DIR, f + ".json"), "utf8")); } catch { x = null; } }
    semana.push({ fecha: f, unicos: x?.unicos.length || 0, vistas: x?.vistas || 0, pedidos: porDia[f] || 0 });
  }
  return {
    ahora,
    activos: activos.map(({ sid, ...a }) => ({ ...a, id: sid.slice(0, 6) })),
    hoy: { unicos: d.unicos.length, vistas: d.vistas, pedidos: porDia[d.fecha] || 0, ciudades: d.ciudades, paises: d.paises, productos: d.productos, origenes: d.origenes, disp: d.disp, horas: d.horas },
    semana,
  };
}
