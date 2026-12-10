import "server-only";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { conCandado, escribirSeguro } from "./archivo";
import { DATA_DIR } from "./store";
import { claveCoincide } from "./usuarios";

/**
 * Vendedores: personas que venden con sus propios links (?v=ID). Entran al panel con un acceso limitado a vender:
 * nunca ven costos, proveedores, márgenes, el % mayorista ni los ajustes.
 * Las ventas que llegan por sus links quedan a su nombre (ver `vendedorDeLaVisita`).
 */
export type Vendedor = {
  /** ID público y corto que va en sus links: ?v=ab12cd */
  id: string;
  usuario: string;
  nombre: string;
  celular?: string;
  activo: boolean;
  creado: string;
  salt: string;
  hash: string;
};
export type VendedorPanel = Omit<Vendedor, "salt" | "hash">;
type Archivo = { vendedores: Vendedor[]; /** días que dura la referencia del link */ dias?: number };

const FILE = path.join(DATA_DIR, "vendedores.json");
export const DIAS_DEFAULT = 30;
export const idVendedorValido = (v: unknown): v is string => typeof v === "string" && /^[a-z0-9]{6}$/.test(v);

async function leer(): Promise<Archivo> {
  try { const j = JSON.parse(await fs.readFile(FILE, "utf8")); return { vendedores: Array.isArray(j.vendedores) ? j.vendedores : [], dias: j.dias }; }
  catch { return { vendedores: [] }; }
}
export const getVendedores = async () => (await leer()).vendedores;
/** Cuántos días dura la referencia de un link de vendedor (1 a 365) */
export const diasReferencia = async () => limpiarDias((await leer()).dias);
export const limpiarDias = (d: unknown) => Math.min(Math.max(Math.round(Number(d) || DIAS_DEFAULT), 1), 365);

/** Cambia el archivo de vendedores, un cambio a la vez */
export function cambiarVendedores<T>(fn: (a: Archivo) => Promise<T> | T): Promise<T> {
  return conCandado("vendedores", async () => {
    const a = await leer();
    const r = await fn(a);
    await fs.mkdir(DATA_DIR, { recursive: true });
    await escribirSeguro(FILE, JSON.stringify({ dias: a.dias ?? DIAS_DEFAULT, vendedores: a.vendedores }, null, 2));
    return r;
  });
}

export const sinClaveV = ({ salt: _s, hash: _h, ...v }: Vendedor): VendedorPanel => v;

/** ID corto nuevo (sin letras que se confunden: 0/o, 1/l/i) */
export function nuevoIdVendedor(usados: Set<string>) {
  const A = "abcdefghjkmnpqrstuvwxyz23456789";
  for (;;) {
    let s = "";
    for (const b of crypto.randomBytes(6)) s += A[b % A.length];
    if (!usados.has(s)) return s;
  }
}

/** Vendedor activo con ese ID (o null) */
export async function vendedorActivo(id: unknown) {
  if (!idVendedorValido(id)) return null;
  return (await getVendedores()).find((v) => v.id === id && v.activo) || null;
}

/** Devuelve el vendedor si usuario+contraseña coinciden y está activo */
export async function verificarVendedor(usuario: string, pass: string) {
  const v = (await getVendedores()).find((x) => x.usuario === usuario.trim().toLowerCase());
  const ok = await claveCoincide(v, pass);
  return ok && v && v.activo ? v : null;
}

// ── Referencia del link ──────────────────────────────────────────────────────
// Firmada por el servidor: "id.fecha.firma". Se guarda en una cookie httpOnly y una copia en localStorage
// (por si el navegador borra la cookie). Nadie puede inventar una ni cambiarle el vendedor sin romper la firma.
function firma(msg: string) {
  return crypto.createHmac("sha256", process.env.AUTH_SECRET || process.env.ADMIN_PASSWORD || "x").update("ref." + msg).digest("base64url").slice(0, 22);
}
export function firmarReferencia(id: string, ts = Date.now()) {
  return `${id}.${ts}.${firma(`${id}.${ts}`)}`;
}
/** Lee una referencia firmada: { id, ts } si la firma es buena (no revisa vigencia ni si el vendedor sigue activo) */
export function leerReferencia(tok: unknown): { id: string; ts: number } | null {
  if (typeof tok !== "string" || tok.length > 80) return null;
  const [id, ts, sig] = tok.split(".");
  if (!idVendedorValido(id) || !/^\d{13}$/.test(ts || "") || !sig) return null;
  const good = firma(`${id}.${ts}`);
  if (sig.length !== good.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return null;
  return { id, ts: Number(ts) };
}

/**
 * A qué vendedor se le atribuye una compra. Recibe las referencias que trae el navegador (cookie y copia de localStorage);
 * solo cuentan las firmadas por el servidor, vigentes y de vendedores que existen y están activos.
 * Si el cliente llegó por links de dos vendedores, gana el ÚLTIMO link que abrió (la referencia más reciente).
 */
export async function vendedorDeLaVisita(refs: unknown[]): Promise<string | undefined> {
  const dias = await diasReferencia();
  const ahora = Date.now();
  const validas = refs.map(leerReferencia).filter((r): r is { id: string; ts: number } => !!r && r.ts <= ahora + 60e3 && ahora - r.ts < dias * 864e5)
    .sort((a, b) => b.ts - a.ts);
  if (!validas.length) return undefined;
  const activos = new Set((await getVendedores()).filter((v) => v.activo).map((v) => v.id));
  // la más reciente; si ese vendedor ya no está activo, la compra no se le asigna a nadie (no se "salta" a uno anterior)
  return activos.has(validas[0].id) ? validas[0].id : undefined;
}
