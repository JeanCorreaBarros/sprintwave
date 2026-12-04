import "server-only";
import { cookies } from "next/headers";
import { COOKIE, verifyToken } from "./auth";

/** Verificación real de sesión dentro de cada API del panel */
export async function requireAdmin() {
  const c = await cookies();
  if (!(await verifyToken(c.get(COOKIE)?.value))) {
    return Response.json({ error: "No autorizado" }, { status: 401 });
  }
  return null;
}
