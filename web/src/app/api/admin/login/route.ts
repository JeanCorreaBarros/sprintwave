import { cookies } from "next/headers";
import { COOKIE, checkLogin, cookieMaxAge, createToken } from "@/lib/auth";
import { verificarUsuario } from "@/lib/usuarios";
import { verificarVendedor } from "@/lib/vendedores";
import { borrar, cuantas, ipCliente, sumar } from "@/lib/limite";

const VENTANA = 15 * 60e3;

export async function POST(req: Request) {
  if (!process.env.ADMIN_PASSWORD) {
    return Response.json({ error: "Falta configurar ADMIN_PASSWORD en el archivo .env" }, { status: 500 });
  }
  const ip = ipCliente(req);
  const { usuario, password } = await req.json().catch(() => ({}));
  const u = String(usuario || "").slice(0, 80), pw = String(password || "").slice(0, 200);
  const quien = u.trim().toLowerCase();
  // Fuerza bruta: 8 fallos por IP, 20 por usuario y 100 en total cada 15 min
  // (aunque el atacante invente IPs, el límite por usuario y el total lo frenan)
  if (cuantas(`login:ip:${ip}`, VENTANA) >= 8 || cuantas(`login:u:${quien}`, VENTANA) >= 20 || cuantas("login:total", VENTANA) >= 100)
    return Response.json({ error: "Demasiados intentos. Espera 15 minutos." }, { status: 429 });
  // El master (del .env) o un usuario creado en el panel
  // …o un vendedor (su sesión es "v-<id>": acceso limitado a vender)
  const vend = async () => { const v = await verificarVendedor(u, pw); return v ? "v-" + v.id : undefined; };
  const uid = checkLogin(u, pw) ? "master" : (await verificarUsuario(u, pw))?.id || (await vend());
  if (!uid) {
    sumar(`login:ip:${ip}`, VENTANA); sumar(`login:u:${quien}`, VENTANA); sumar("login:total", VENTANA);
    await new Promise((r) => setTimeout(r, 600));
    return Response.json({ error: "Usuario o contraseña incorrectos" }, { status: 401 });
  }
  borrar(`login:ip:${ip}`);
  (await cookies()).set(COOKIE, await createToken(uid), {
    httpOnly: true, sameSite: "lax", path: "/", maxAge: cookieMaxAge,
    secure: req.headers.get("x-forwarded-proto") === "https" || new URL(req.url).protocol === "https:",
  });
  return Response.json({ ok: true });
}

export async function DELETE() {
  (await cookies()).delete(COOKIE);
  return Response.json({ ok: true });
}
