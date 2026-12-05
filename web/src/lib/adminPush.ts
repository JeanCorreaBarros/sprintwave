import "server-only";
import { conCandado, escribirSeguro } from "./archivo";
import fs from "node:fs/promises";
import path from "node:path";
import webpush from "web-push";
import { DATA_DIR } from "./store";
import { vapid } from "./push";

// Notificaciones para el dueño de la tienda (celular/PC donde activó los avisos en el panel)
export type TipoAviso = "pedidos" | "mensajes" | "visitantes" | "precios";
export type Prefs = Record<TipoAviso, boolean>;
type SubAdmin = { endpoint: string; keys: { p256dh: string; auth: string }; prefs: Prefs; fecha: string; disp: string };

const FILE = path.join(DATA_DIR, "admin-push.json");
const BANDEJA = path.join(DATA_DIR, "avisos-admin.json");

/** Bandeja de notificaciones del panel (la campanita): se guarda siempre, llegue o no el push */
export type AvisoGuardado = { id: string; tipo: TipoAviso; title: string; body: string; url: string; fecha: string; leido: boolean };
export async function leerBandeja(): Promise<AvisoGuardado[]> {
  try { return JSON.parse(await fs.readFile(BANDEJA, "utf8")).items || []; } catch { return []; }
}
async function guardarBandeja(items: AvisoGuardado[]) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await escribirSeguro(BANDEJA, JSON.stringify({ items: items.slice(0, 200) }));
}
export async function marcarLeidos(id?: string) {
  await conCandado("bandeja", async () => guardarBandeja((await leerBandeja()).map((a) => (!id || a.id === id ? { ...a, leido: true } : a))));
}
export async function vaciarBandeja() { await conCandado("bandeja", () => guardarBandeja([])); }
// las escrituras se hacen en fila para no pisarse si llegan dos avisos a la vez
let fila: Promise<unknown> = Promise.resolve();
function aBandeja(a: Omit<AvisoGuardado, "id" | "fecha" | "leido">) {
  fila = fila.then(async () => {
    const nuevo: AvisoGuardado = { ...a, id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), fecha: new Date().toISOString(), leido: false };
    await conCandado("bandeja", async () => guardarBandeja([nuevo, ...(await leerBandeja())]));
  }).catch(() => {});
  return fila;
}
export const PREFS_DEFAULT: Prefs = { pedidos: true, mensajes: true, visitantes: true, precios: true };

async function leer(): Promise<SubAdmin[]> {
  try { return JSON.parse(await fs.readFile(FILE, "utf8")).subs || []; } catch { return []; }
}
async function guardar(subs: SubAdmin[]) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await escribirSeguro(FILE, JSON.stringify({ subs }, null, 1));
}

export async function suscribirAdmin(sub: { endpoint: string; keys: { p256dh: string; auth: string } }, disp: string, prefs?: Partial<Prefs>) {
  const subs = await leer();
  const prev = subs.find((s) => s.endpoint === sub.endpoint);
  const nueva: SubAdmin = { endpoint: sub.endpoint, keys: sub.keys, prefs: { ...PREFS_DEFAULT, ...prev?.prefs, ...prefs }, fecha: new Date().toISOString(), disp: disp.slice(0, 40) };
  await guardar([nueva, ...subs.filter((s) => s.endpoint !== sub.endpoint)].slice(0, 10));
  return nueva.prefs;
}
export async function quitarAdmin(endpoint: string) { await guardar((await leer()).filter((s) => s.endpoint !== endpoint)); }
export async function prefsDe(endpoint: string) { return (await leer()).find((s) => s.endpoint === endpoint)?.prefs || null; }
export async function cuantosAdmin() { return (await leer()).length; }

/** Envía el aviso a todos los dispositivos del admin que tengan activo ese tipo. Nunca lanza error. */
export async function avisarAdmin(tipo: TipoAviso, title: string, body: string, url: string, guardar_ = true) {
  return (await enviarAdmin(tipo, title, body, url, guardar_)).enviados;
}

/** Igual que avisarAdmin, pero dice cuántos llegaron y por qué fallaron los demás (para la prueba) */
export async function enviarAdmin(tipo: TipoAviso, title: string, body: string, url: string, guardar_ = true): Promise<{ enviados: number; destinos: number; errores: string[] }> {
  if (guardar_) await aBandeja({ tipo, title, body, url });
  const errores: string[] = [];
  try {
    const subs = await leer();
    const destino = subs.filter((s) => s.prefs[tipo] ?? PREFS_DEFAULT[tipo]);
    if (!destino.length) return { enviados: 0, destinos: 0, errores };
    const k = await vapid();
    const payload = JSON.stringify({ title, body, url, tag: tipo === "visitantes" ? "visitantes" : `${tipo}-${Date.now()}`, icon: "/favicon.ico" });
    const muertas = new Set<string>();
    let n = 0;
    await Promise.all(destino.map(async (s) => {
      try {
        await webpush.sendNotification(s, payload, { vapidDetails: { subject: "mailto:avisos@example.com", publicKey: k.publicKey, privateKey: k.privateKey }, TTL: tipo === "visitantes" ? 600 : 86400 });
        n++;
      } catch (e) {
        const c = (e as { statusCode?: number }).statusCode;
        if (c === 404 || c === 410) muertas.add(s.endpoint);
        errores.push(`${s.disp}: ${c || ""} ${((e as Error).message || "error").slice(0, 120)}`.trim());
        console.error("[avisos] push falló", s.disp, c, (e as Error).message);
      }
    }));
    if (muertas.size) await guardar(subs.filter((s) => !muertas.has(s.endpoint)));
    return { enviados: n, destinos: destino.length, errores };
  } catch (e) { return { enviados: 0, destinos: 0, errores: [(e as Error).message] }; }
}

// Visitantes: como mucho un aviso cada 2 minutos, agrupando los que llegaron en ese tiempo
const V = globalThis as unknown as { __avisoVis?: { ultimo: number; pendientes: string[]; timer: NodeJS.Timeout | null } };
const vis = (V.__avisoVis ??= { ultimo: 0, pendientes: [], timer: null });
const ESPERA = 2 * 60e3;

export function avisarVisitante(lugar: string, activos: () => number) {
  vis.pendientes.push(lugar || "ubicación desconocida");
  if (vis.timer) return;
  const enviar = () => {
    vis.timer = null; vis.ultimo = Date.now();
    const l = vis.pendientes.splice(0);
    if (!l.length) return;
    const lugares = [...new Set(l)].slice(0, 3).join(", ");
    const n = activos();
    avisarAdmin("visitantes",
      l.length === 1 ? `👀 Nuevo visitante · ${lugares}` : `👀 ${l.length} visitantes nuevos`,
      `${l.length > 1 ? `Desde ${lugares}. ` : ""}${n} ${n === 1 ? "persona viendo" : "personas viendo"} tu tienda ahora.`,
      "/admin/en-vivo", false); // los visitantes no llenan la campanita
  };
  const falta = vis.ultimo + ESPERA - Date.now();
  vis.timer = setTimeout(enviar, Math.max(falta, 3000)); // pequeña espera para agrupar varios
}
