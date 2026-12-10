import "server-only";
import { cookies } from "next/headers";

/** Cookie httpOnly con la referencia FIRMADA del último link de vendedor que abrió este navegador (la crea el servidor) */
export const COOKIE_REF = "ref_v";

export async function referenciaCookie() {
  return (await cookies()).get(COOKIE_REF)?.value || "";
}
export async function guardarReferenciaCookie(tok: string, dias: number) {
  (await cookies()).set(COOKIE_REF, tok, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: dias * 86400 });
}
