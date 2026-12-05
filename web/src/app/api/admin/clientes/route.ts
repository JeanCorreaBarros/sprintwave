import { requireAdmin } from "@/lib/guard";
import { claveValida, editarCliente, listarClientes } from "@/lib/clientes";

export const dynamic = "force-dynamic";

// Base de clientes con su historial de pedidos (solo el dueño)
export async function GET() {
  const deny = await requireAdmin(); if (deny) return deny;
  return Response.json({ clientes: await listarClientes() });
}

export async function PATCH(req: Request) {
  const deny = await requireAdmin(); if (deny) return deny;
  const { clave, nombre, ciudad, direccion, notas } = await req.json().catch(() => ({}));
  if (!claveValida(String(clave || ""))) return Response.json({ error: "Cliente no válido" }, { status: 400 });
  const c = await editarCliente(String(clave), { nombre, ciudad, direccion, notas });
  return Response.json({ cliente: c });
}
