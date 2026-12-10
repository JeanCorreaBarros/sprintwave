import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";

/** Identificador del navegador para la ruleta: lo crea el SERVIDOR (cookie httpOnly; el JavaScript de la página no la ve ni la cambia) */
const COOKIE = "ruleta_id";
const valido = (v: string | undefined): v is string => !!v && /^[\w-]{16,40}$/.test(v);

/** Lee el identificador; con `crear`, lo crea si no existe */
export async function dispositivoRuleta(crear = false) {
  const jar = await cookies();
  const v = jar.get(COOKIE)?.value;
  if (valido(v)) return v;
  if (!crear) return "";
  const id = crypto.randomBytes(16).toString("base64url");
  jar.set(COOKIE, id, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 400 * 86400 });
  return id;
}
