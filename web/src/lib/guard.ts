import "server-only";
import { cookies } from "next/headers";
import { COOKIE, verifyToken } from "./auth";
import { getUsuarios } from "./usuarios";

export type Sesion = { uid: string; master: boolean; nombre: string; usuario: string; catalogos: string[] };

/** Quién está conectado al panel (o null). Un usuario borrado o desactivado pierde la sesión al instante. */
export async function sesion(): Promise<Sesion | null> {
  const uid = await verifyToken((await cookies()).get(COOKIE)?.value);
  if (!uid) return null;
  if (uid === "master") return { uid, master: true, nombre: "Master", usuario: (process.env.ADMIN_USER || "master").toLowerCase(), catalogos: [] };
  const u = (await getUsuarios()).find((x) => x.id === uid && x.activo);
  return u ? { uid, master: false, nombre: u.nombre, usuario: u.usuario, catalogos: u.catalogos } : null;
}
const no = (status: number) => Response.json({ error: status === 401 ? "No autorizado" : "No tienes permiso para esto" }, { status });

/** Solo el master (dueño): todo lo de tenis, precios, costos, ajustes, usuarios… */
export async function requireAdmin() {
  const s = await sesion();
  if (!s) return no(401);
  return s.master ? null : no(403);
}
/** Master, o un usuario con ese catálogo asignado */
export async function requireCatalogo(cat: string) {
  const s = await sesion();
  if (!s) return { deny: no(401), s: null };
  if (!s.master && !s.catalogos.includes(cat)) return { deny: no(403), s };
  return { deny: null, s };
}
export const puedeVer = (s: Sesion, cat: string) => s.master || s.catalogos.includes(cat);
