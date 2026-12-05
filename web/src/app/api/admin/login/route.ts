import { cookies } from "next/headers";
import { COOKIE, checkLogin, cookieMaxAge, createToken } from "@/lib/auth";
import { verificarUsuario } from "@/lib/usuarios";

const attempts = new Map<string, { n: number; t: number }>();

export async function POST(req: Request) {
  if (!process.env.ADMIN_PASSWORD) {
    return Response.json({ error: "Falta configurar ADMIN_PASSWORD en el archivo .env" }, { status: 500 });
  }
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] || "local";
  const a = attempts.get(ip) || { n: 0, t: Date.now() };
  if (Date.now() - a.t > 15 * 60e3) { a.n = 0; a.t = Date.now(); }
  if (a.n >= 8) return Response.json({ error: "Demasiados intentos. Espera 15 minutos." }, { status: 429 });

  const { usuario, password } = await req.json().catch(() => ({}));
  const u = String(usuario || ""), pw = String(password || "");
  // El master (del .env) o un usuario creado en el panel
  const uid = checkLogin(u, pw) ? "master" : (await verificarUsuario(u, pw))?.id;
  if (!uid) {
    a.n++; attempts.set(ip, a);
    await new Promise((r) => setTimeout(r, 600));
    return Response.json({ error: "Usuario o contraseña incorrectos" }, { status: 401 });
  }
  attempts.delete(ip);
  (await cookies()).set(COOKIE, await createToken(uid), {
    httpOnly: true, sameSite: "lax", path: "/", maxAge: cookieMaxAge,
    secure: req.headers.get("x-forwarded-proto") === "https",
  });
  return Response.json({ ok: true });
}

export async function DELETE() {
  (await cookies()).delete(COOKIE);
  return Response.json({ ok: true });
}
