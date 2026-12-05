// Sesión del panel: cookie firmada con HMAC (Web Crypto, sirve en proxy y en route handlers)
// Formato: exp.uid.firma  (uid = "master" o el id de un usuario). El formato viejo exp.firma = master.
export const COOKIE = "adm_session";
const enc = new TextEncoder();

function secret() {
  return process.env.AUTH_SECRET || process.env.ADMIN_PASSWORD || "";
}
async function hmac(msg: string) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret()), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(msg));
  return Buffer.from(sig).toString("base64url");
}
function same(a: string, b: string) {
  if (!b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < b.length; i++) diff |= b.charCodeAt(i) ^ a.charCodeAt(i);
  return diff === 0;
}
const DAYS = 30;
export async function createToken(uid = "master") {
  const exp = Date.now() + DAYS * 864e5;
  return `${exp}.${uid}.${await hmac(`admin.${exp}.${uid}`)}`;
}
/** Devuelve el uid de la sesión ("master" o id de usuario), o null si no es válida */
export async function verifyToken(token?: string | null): Promise<string | null> {
  if (!token || !secret()) return null;
  const parts = token.split(".");
  const [exp] = parts;
  if (!exp || Number(exp) < Date.now()) return null;
  if (parts.length === 2) return same(await hmac("admin." + exp), parts[1]) ? "master" : null;
  if (parts.length !== 3 || !/^[\w-]{1,40}$/.test(parts[1])) return null;
  return same(await hmac(`admin.${exp}.${parts[1]}`), parts[2]) ? parts[1] : null;
}
export const adminUser = () => (process.env.ADMIN_USER || "master").trim().toLowerCase();
/** Usuario (sin distinguir mayúsculas) y contraseña del master, comparados en tiempo constante */
export function checkLogin(user: string, pass: string) {
  const u = same(user.trim().toLowerCase(), adminUser());
  const p = same(pass, process.env.ADMIN_PASSWORD || "");
  return u && p;
}
export const cookieMaxAge = DAYS * 86400;
