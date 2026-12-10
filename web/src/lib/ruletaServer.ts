import "server-only";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { conCandado, escribirSeguro } from "./archivo";
import { DATA_DIR, getAjustes } from "./store";
import { descuentoPremio, limpiarRuleta, ruletaLista, type ConfigRuleta, type PremioGanado, type PremioPedido, type PremioRuleta } from "./ruleta";

// Registro de la ruleta en el servidor (data/ruleta.json):
// - quién ya giró y cuándo: por navegador (cookie del servidor) y por IP. La IP se guarda como hash, nunca en claro.
// - los premios entregados: código firmado, de un solo uso, con vencimiento y atado al navegador que lo ganó.
// Un premio que no esté aquí, vencido, ya usado o de otro navegador no se aplica aunque el navegador lo mande.
const ARCHIVO = path.join(DATA_DIR, "ruleta.json");
type Giro = { fecha: string; ip: string; dispositivo: string; premio: string };
type PremioRegistrado = Omit<PremioGanado, "codigo"> & { premioId: string; creado: string; usado?: string; dispositivo?: string };
type Registro = {
  giros: Record<string, number[]>;
  premios: Record<string, PremioRegistrado>;
  /** historial de participaciones (IP y navegador en hash) */
  historial?: Giro[];
  total: { giros: number; ganados: number; usados: number };
  reiniciado?: string;
};
const VACIO = (): Registro => ({ giros: {}, premios: {}, historial: [], total: { giros: 0, ganados: 0, usados: 0 } });

async function leer(): Promise<Registro> {
  try { return { ...VACIO(), ...JSON.parse(await fs.readFile(ARCHIVO, "utf8")) }; } catch { return VACIO(); }
}
async function guardar(r: Registro) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await escribirSeguro(ARCHIVO, JSON.stringify(r));
}
const conRegistro = <T>(fn: (r: Registro) => Promise<T> | T) => conCandado("ruleta", async () => {
  const r = await leer();
  const out = await fn(r);
  await guardar(r);
  return out;
});

const secreto = () => process.env.AUTH_SECRET || process.env.ADMIN_PASSWORD || "x";
const firma = (id: string) => crypto.createHmac("sha256", secreto()).update("rul." + id).digest("base64url").slice(0, 16);
/** Código del premio: id aleatorio + firma (no se puede inventar uno válido sin el secreto del servidor) */
const nuevoCodigo = () => { const id = crypto.randomBytes(9).toString("base64url"); return `${id}.${firma(id)}`; };
function codigoValido(c: unknown): c is string {
  if (typeof c !== "string" || c.length > 60) return false;
  const [id, f, ...resto] = c.split(".");
  if (!id || !f || resto.length || id.length > 20) return false;
  const bien = firma(id);
  return f.length === bien.length && crypto.timingSafeEqual(Buffer.from(f), Buffer.from(bien));
}
/** hash con el secreto del servidor: dato personal que no se guarda en claro */
const hash = (tipo: string, v: string) => crypto.createHmac("sha256", secreto()).update(`${tipo}.${v}`).digest("base64url").slice(0, 20);

/** Sorteo con los pesos (azar criptográfico del servidor). Devuelve la posición de la casilla ganadora */
export function sortear(premios: Pick<PremioRuleta, "peso">[], azar: (max: number) => number = (m) => crypto.randomInt(m)) {
  const pesos = premios.map((p) => Math.max(0, Math.round(p.peso * 100)));
  const suma = pesos.reduce((a, b) => a + b, 0);
  if (suma <= 0) throw new Error("La ruleta no tiene premios con probabilidad");
  let n = azar(suma);
  for (let i = 0; i < pesos.length; i++) { if (n < pesos[i]) return i; n -= pesos[i]; }
  return pesos.length - 1;
}

export async function configRuleta(): Promise<ConfigRuleta> {
  return limpiarRuleta((await getAjustes()).ruleta);
}
/** milisegundos entre giros (Infinity = una sola vez para siempre) */
const esperaDe = (c: ConfigRuleta) => (c.soloUnaVez ? Infinity : c.esperaHoras * 3600e3);

function quitarViejos(r: Registro, esperaMs: number) {
  const ahora = Date.now();
  if (Number.isFinite(esperaMs)) for (const [k, v] of Object.entries(r.giros)) {
    const f = v.filter((t) => ahora - t < esperaMs);
    if (f.length) r.giros[k] = f; else delete r.giros[k];
  }
  // premios vencidos hace más de 30 días ya no hacen falta
  for (const [k, p] of Object.entries(r.premios)) if (ahora - Date.parse(p.vence) > 30 * 864e5) delete r.premios[k];
  if ((r.historial?.length || 0) > 5000) r.historial = r.historial!.slice(-5000);
}

/**
 * Regla: UN giro por cliente O por IP en el periodo. Si ya giró ese navegador, o ya giró alguien desde esa IP, no puede.
 * Devuelve desde cuándo puede volver: 0 = ya puede; Infinity = nunca (una sola vez).
 */
function hastaCuando(r: Registro, llaves: string[], espera: number) {
  const ahora = Date.now();
  let hasta = 0;
  for (const k of llaves) {
    const v = (r.giros[k] || []).filter((t) => !Number.isFinite(espera) || ahora - t < espera);
    if (v.length) hasta = Math.max(hasta, v[v.length - 1] + espera);
  }
  return hasta > ahora ? hasta : 0;
}
const llavesDe = (dispositivo: string, ip: string) => ["d:" + hash("dis", dispositivo), "ip:" + hash("ip", ip)];
/** para el JSON: -1 = nunca más (una sola vez) */
const aJson = (t: number) => (Number.isFinite(t) ? t : -1);

/** Cuándo puede volver a girar este navegador / IP (0 = ya puede, -1 = ya participó y es una sola vez) */
export async function proximoGiro(dispositivo: string, ip: string) {
  const c = await configRuleta();
  return aJson(hastaCuando(await leer(), llavesDe(dispositivo, ip), esperaDe(c)));
}

export type ResultadoGiro =
  | { ok: true; indice: number; premio: PremioGanado | null; texto: string; proximo: number }
  | { ok: false; error: string; proximo?: number };

/** Gira la ruleta para este navegador: el servidor decide la casilla con los pesos guardados */
export async function girar(dispositivo: string, ip: string): Promise<ResultadoGiro> {
  const c = await configRuleta();
  if (!ruletaLista(c)) return { ok: false, error: "La ruleta no está disponible en este momento" };
  const espera = esperaDe(c);
  return conRegistro((r) => {
    quitarViejos(r, espera);
    const ahora = Date.now();
    const llaves = llavesDe(dispositivo, ip);
    const hasta = hastaCuando(r, llaves, espera);
    if (hasta) return { ok: false as const, error: "Ya participaste en la ruleta 🙌", proximo: aJson(hasta) };
    const indice = sortear(c.premios);
    const p = c.premios[indice];
    for (const k of llaves) r.giros[k] = [...(r.giros[k] || []), ahora].slice(-20);
    r.total.giros++;
    let premio: PremioGanado | null = null;
    if (p.tipo !== "nada") {
      const codigo = nuevoCodigo();
      const vence = new Date(ahora + c.diasPremio * 864e5).toISOString();
      r.premios[codigo] = { premioId: p.id, texto: p.texto, tipo: p.tipo, valor: p.valor, compraMinima: c.compraMinima, vence, creado: new Date(ahora).toISOString(), dispositivo: llaves[0] };
      r.total.ganados++;
      premio = { codigo, texto: p.texto, tipo: p.tipo, valor: p.valor, vence, compraMinima: c.compraMinima };
    }
    (r.historial ||= []).push({ fecha: new Date(ahora).toISOString(), ip: llaves[1].slice(3), dispositivo: llaves[0].slice(2), premio: p.texto });
    return { ok: true as const, indice, premio, texto: p.texto, proximo: aJson(ahora + espera) };
  });
}

/** ¿Sigue vigente este premio para este navegador? (para que la bolsa no muestre uno vencido, usado o ajeno) */
export async function estadoPremio(codigo: unknown, dispositivo: string): Promise<PremioGanado | null> {
  if (!codigoValido(codigo)) return null;
  const p = (await leer()).premios[codigo];
  if (!p || p.usado || Date.parse(p.vence) < Date.now()) return null;
  if (p.dispositivo && p.dispositivo !== llavesDe(dispositivo, "")[0]) return null;
  return { codigo, texto: p.texto, tipo: p.tipo, valor: p.valor, vence: p.vence, compraMinima: p.compraMinima };
}

/**
 * Al crear el pedido: valida el premio (firma, registro, navegador que lo ganó, vencimiento, uso y compra mínima)
 * y lo marca como usado. El tipo, el valor y el descuento salen del registro del servidor, nunca del navegador.
 */
export async function usarPremio(codigo: unknown, subtotal: number, precioUnidad: number, pedidoId: string, dispositivo: string): Promise<{ premio: PremioPedido } | { error: string }> {
  if (!codigoValido(codigo)) return { error: "El premio de la ruleta no es válido" };
  return conRegistro((r) => {
    const p = r.premios[codigo];
    if (!p) return { error: "El premio de la ruleta no es válido" };
    if (p.dispositivo && p.dispositivo !== llavesDe(dispositivo, "")[0]) return { error: "El premio de la ruleta no es válido en este dispositivo" };
    if (p.usado) return { error: "Tu premio de la ruleta ya se usó en otro pedido" };
    if (Date.parse(p.vence) < Date.now()) return { error: "Tu premio de la ruleta ya venció" };
    if (p.compraMinima && subtotal < p.compraMinima) return { error: "Tu pedido no llega a la compra mínima para usar el premio" };
    p.usado = pedidoId;
    r.total.usados++;
    return { premio: { codigo, texto: p.texto, tipo: p.tipo, valor: p.valor, descuento: descuentoPremio(p, Number.isFinite(precioUnidad) ? precioUnidad : 0) } };
  });
}

/** Si el pedido no se pudo guardar, el premio vuelve a quedar libre */
export async function liberarPremio(codigo: string, pedidoId: string) {
  await conRegistro((r) => {
    const p = r.premios[codigo];
    if (p?.usado === pedidoId) { delete p.usado; r.total.usados = Math.max(0, r.total.usados - 1); }
  });
}

/** Nueva campaña: todos pueden volver a girar. Los premios ya ganados se conservan */
export async function reiniciarGiros() {
  await conRegistro((r) => { r.giros = {}; r.reiniciado = new Date().toISOString(); });
}

/** Números para el panel */
export async function resumenRuleta() {
  const r = await leer();
  const ahora = Date.now();
  const vigentes = Object.values(r.premios).filter((p) => !p.usado && Date.parse(p.vence) >= ahora).length;
  const participantes = new Set(Object.keys(r.giros).filter((k) => k.startsWith("d:"))).size;
  return { ...r.total, vigentes, participantes, reiniciado: r.reiniciado || null };
}
