import { requireAdmin } from "@/lib/guard";
import { borrarClientes, claveValida, editarCliente, listarClientes } from "@/lib/clientes";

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

// Elimina clientes sin pedidos (los que tienen historial se quedan)
export async function DELETE(req: Request) {
  const deny = await requireAdmin(); if (deny) return deny;
  const { claves } = await req.json().catch(() => ({}));
  const l = (Array.isArray(claves) ? claves : []).map(String).filter(claveValida).slice(0, 1000);
  if (!l.length) return Response.json({ error: "Elige al menos un cliente" }, { status: 400 });
  return Response.json({ borrados: await borrarClientes(l) });
}
