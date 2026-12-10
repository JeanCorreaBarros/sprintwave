import crypto from "node:crypto";
import { requireAdmin } from "@/lib/guard";
import { adminUser } from "@/lib/auth";
import { getCatalogos } from "@/lib/catalogos";
import { getVendedores } from "@/lib/vendedores";
import { claveNueva, getUsuarios, saveUsuarios, sinClave, usuarioValido, type Usuario } from "@/lib/usuarios";

export const dynamic = "force-dynamic";

// Usuarios del panel: solo el master los ve y los administra
export async function GET() {
  const deny = await requireAdmin(); if (deny) return deny;
  return Response.json({ usuarios: (await getUsuarios()).map(sinClave) });
}

async function validar(b: { nombre?: unknown; catalogos?: unknown; password?: unknown }, nuevo: boolean) {
  const ids = new Set((await getCatalogos()).map((c) => c.id));
  const catalogos = (Array.isArray(b.catalogos) ? b.catalogos : []).map(String).filter((c) => ids.has(c));
  if (!catalogos.length) return { error: "Elige al menos un catálogo para este usuario" };
  const pw = String(b.password || "");
  if ((nuevo || pw) && pw.length < 8) return { error: "La contraseña debe tener mínimo 8 caracteres" };
  return { catalogos, pw, nombre: String(b.nombre || "").trim().slice(0, 40) };
}

export async function POST(req: Request) {
  const deny = await requireAdmin(); if (deny) return deny;
  const b = await req.json().catch(() => ({}));
  const usuario = String(b.usuario || "").trim().toLowerCase();
  if (!usuarioValido(usuario)) return Response.json({ error: "Usuario de 3 a 30 letras, números, punto o guion (sin espacios)" }, { status: 400 });
  const l = await getUsuarios();
  if (usuario === adminUser() || l.some((u) => u.usuario === usuario) || (await getVendedores()).some((v) => v.usuario === usuario)) return Response.json({ error: "Ese usuario ya existe" }, { status: 400 });
  const v = await validar(b, true);
  if ("error" in v) return Response.json(v, { status: 400 });
  const u: Usuario = { id: crypto.randomBytes(6).toString("hex"), usuario, nombre: v.nombre || usuario, catalogos: v.catalogos, activo: true, creado: new Date().toISOString(), ...(await claveNueva(v.pw)) };
  await saveUsuarios([...l, u]);
  return Response.json({ usuario: sinClave(u) });
}

export async function PATCH(req: Request) {
  const deny = await requireAdmin(); if (deny) return deny;
  const b = await req.json().catch(() => ({}));
  const l = await getUsuarios();
  const i = l.findIndex((u) => u.id === b.id);
  if (i < 0) return Response.json({ error: "No existe" }, { status: 404 });
  const v = await validar({ ...sinClave(l[i]), ...b }, false);
  if ("error" in v) return Response.json(v, { status: 400 });
  l[i] = { ...l[i], nombre: v.nombre || l[i].nombre, catalogos: v.catalogos, activo: typeof b.activo === "boolean" ? b.activo : l[i].activo, ...(v.pw ? await claveNueva(v.pw) : {}) };
  await saveUsuarios(l);
  return Response.json({ usuario: sinClave(l[i]) });
}

export async function DELETE(req: Request) {
  const deny = await requireAdmin(); if (deny) return deny;
  const id = new URL(req.url).searchParams.get("id");
  await saveUsuarios((await getUsuarios()).filter((u) => u.id !== id));
  return Response.json({ ok: true });
}
