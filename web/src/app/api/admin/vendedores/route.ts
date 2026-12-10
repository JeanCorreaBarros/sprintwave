import { requireAdmin } from "@/lib/guard";
import { adminUser } from "@/lib/auth";
import { claveNueva, getUsuarios, usuarioValido } from "@/lib/usuarios";
import { listPedidos } from "@/lib/pedidos";
import { cambiarVendedores, diasReferencia, getVendedores, limpiarDias, nuevoIdVendedor, sinClaveV, type Vendedor } from "@/lib/vendedores";

export const dynamic = "force-dynamic";

// Vendedores: solo el dueño (master) los ve y los administra
export async function GET() {
  const deny = await requireAdmin(); if (deny) return deny;
  const [vendedores, pedidos, dias] = await Promise.all([getVendedores(), listPedidos(), diasReferencia()]);
  // por vendedor: cuántos pedidos y cuánto suman (los cancelados no suman)
  const stats: Record<string, { pedidos: number; total: number; cancelados: number }> = {};
  for (const p of pedidos) {
    if (!p.vendedor) continue;
    const s = (stats[p.vendedor] ??= { pedidos: 0, total: 0, cancelados: 0 });
    if (p.estado === "cancelado") s.cancelados++;
    else { s.pedidos++; s.total += p.total; }
  }
  return Response.json({ dias, vendedores: vendedores.map((v) => ({ ...sinClaveV(v), ...(stats[v.id] || { pedidos: 0, total: 0, cancelados: 0 }) })) });
}

const limpiarCel = (c: unknown) => String(c || "").replace(/\D/g, "").slice(-10);

export async function POST(req: Request) {
  const deny = await requireAdmin(); if (deny) return deny;
  const b = await req.json().catch(() => ({}));
  const usuario = String(b.usuario || "").trim().toLowerCase();
  if (!usuarioValido(usuario)) return Response.json({ error: "Usuario de 3 a 30 letras, números, punto o guion (sin espacios)" }, { status: 400 });
  const pw = String(b.password || "");
  if (pw.length < 8) return Response.json({ error: "La contraseña debe tener mínimo 8 caracteres" }, { status: 400 });
  const nombre = String(b.nombre || "").trim().slice(0, 40);
  if (!nombre) return Response.json({ error: "Escribe el nombre del vendedor" }, { status: 400 });
  const usuarios = await getUsuarios();
  const clave = await claveNueva(pw);
  const r = await cambiarVendedores((a) => {
    if (usuario === adminUser() || usuarios.some((u) => u.usuario === usuario) || a.vendedores.some((v) => v.usuario === usuario)) return null;
    const v: Vendedor = { id: nuevoIdVendedor(new Set(a.vendedores.map((x) => x.id))), usuario, nombre, celular: limpiarCel(b.celular) || undefined, activo: true, creado: new Date().toISOString(), ...clave };
    a.vendedores.push(v);
    return v;
  });
  if (!r) return Response.json({ error: "Ese usuario ya existe" }, { status: 400 });
  return Response.json({ vendedor: sinClaveV(r) });
}

/** Editar un vendedor (nombre, celular, activo, contraseña) o la vigencia de los links ({ dias }) */
export async function PATCH(req: Request) {
  const deny = await requireAdmin(); if (deny) return deny;
  const b = await req.json().catch(() => ({}));
  if (!b.id && "dias" in b) {
    const dias = limpiarDias(b.dias);
    await cambiarVendedores((a) => { a.dias = dias; });
    return Response.json({ dias });
  }
  const pw = String(b.password || "");
  if (pw && pw.length < 8) return Response.json({ error: "La contraseña debe tener mínimo 8 caracteres" }, { status: 400 });
  const clave = pw ? await claveNueva(pw) : {};
  const r = await cambiarVendedores((a) => {
    const v = a.vendedores.find((x) => x.id === b.id);
    if (!v) return null;
    if (typeof b.nombre === "string" && b.nombre.trim()) v.nombre = b.nombre.trim().slice(0, 40);
    if ("celular" in b) v.celular = limpiarCel(b.celular) || undefined;
    if (typeof b.activo === "boolean") v.activo = b.activo;
    Object.assign(v, clave);
    return v;
  });
  if (!r) return Response.json({ error: "No existe" }, { status: 404 });
  return Response.json({ vendedor: sinClaveV(r) });
}
