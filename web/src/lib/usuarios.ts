import "server-only";
import { escribirSeguro } from "./archivo";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { DATA_DIR } from "./store";

// Usuarios del panel (además del master del .env). Cada uno solo entra a los catálogos que tenga asignados.
export type Usuario = {
  id: string; usuario: string; nombre: string; catalogos: string[]; activo: boolean; creado: string;
  salt: string; hash: string;
};
export type UsuarioPanel = Omit<Usuario, "salt" | "hash">;
const FILE = path.join(DATA_DIR, "usuarios.json");

export async function getUsuarios(): Promise<Usuario[]> {
  try { return JSON.parse(await fs.readFile(FILE, "utf8")).usuarios || []; } catch { return []; }
}
export async function saveUsuarios(l: Usuario[]) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await escribirSeguro(FILE, JSON.stringify({ usuarios: l }, null, 2));
}
export const sinClave = ({ salt: _s, hash: _h, ...u }: Usuario): UsuarioPanel => u;
export const usuarioValido = (u: string) => /^[a-z0-9._-]{3,30}$/.test(u);

function derivar(pass: string, salt: string) {
  return new Promise<string>((res, rej) => crypto.scrypt(pass, salt, 32, (e, k) => (e ? rej(e) : res(k.toString("base64url")))));
}
export async function claveNueva(pass: string) {
  const salt = crypto.randomBytes(16).toString("base64url");
  return { salt, hash: await derivar(pass, salt) };
}
/** ¿La contraseña coincide con esta sal y hash? (si no hay cuenta igual deriva, para no revelar por tiempo si existe) */
export async function claveCoincide(cuenta: { salt: string; hash: string } | undefined, pass: string) {
  const h = await derivar(pass, cuenta?.salt || "x".repeat(22));
  if (!cuenta) return false;
  const a = Buffer.from(h), b = Buffer.from(cuenta.hash);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
/** Devuelve el usuario si usuario+contraseña coinciden (y está activo) */
export async function verificarUsuario(usuario: string, pass: string) {
  const u = (await getUsuarios()).find((x) => x.usuario === usuario.trim().toLowerCase());
  // siempre deriva para no revelar por tiempo si el usuario existe
  const h = await derivar(pass, u?.salt || "x".repeat(22));
  if (!u || !u.activo) return null;
  const a = Buffer.from(h), b = Buffer.from(u.hash);
  return a.length === b.length && crypto.timingSafeEqual(a, b) ? u : null;
}
