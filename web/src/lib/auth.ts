// Sesión del administrador: cookie firmada con HMAC (Web Crypto, sirve en proxy y en route handlers)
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
const DAYS = 30;
export async function createToken() {
  const exp = Date.now() + DAYS * 864e5;
  return `${exp}.${await hmac("admin." + exp)}`;
}
export async function verifyToken(token?: string | null) {
  if (!token || !secret()) return false;
  const [exp, sig] = token.split(".");
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  const good = await hmac("admin." + exp);
  if (good.length !== sig.length) return false;
  let diff = 0;
  for (let i = 0; i < good.length; i++) diff |= good.charCodeAt(i) ^ sig.charCodeAt(i);
  return diff === 0;
}
function same(a: string, b: string) {
  if (!b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < b.length; i++) diff |= b.charCodeAt(i) ^ a.charCodeAt(i);
  return diff === 0;
}
export const adminUser = () => (process.env.ADMIN_USER || "master").trim().toLowerCase();
/** Usuario (sin distinguir mayúsculas) y contraseña del administrador, comparados en tiempo constante */
export function checkLogin(user: string, pass: string) {
  const u = same(user.trim().toLowerCase(), adminUser());
  const p = same(pass, process.env.ADMIN_PASSWORD || "");
  return u && p;
}
export const cookieMaxAge = DAYS * 86400;
