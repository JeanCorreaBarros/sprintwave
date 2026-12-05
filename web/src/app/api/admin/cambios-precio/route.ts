import { requireAdmin } from "@/lib/guard";
import { borrarCambios, leerCambios, marcarVistos } from "@/lib/cambiosPrecio";

export const dynamic = "force-dynamic";

// Solo el dueño: cambios de precio que trajo la tienda en los escaneos
export async function GET() {
  const deny = await requireAdmin(); if (deny) return deny;
  const items = await leerCambios();
  return Response.json({ items, sinVer: items.filter((c) => !c.visto).length });
}

// Marcar como revisado (uno con { k } o todos)
export async function POST(req: Request) {
  const deny = await requireAdmin(); if (deny) return deny;
  const { k } = await req.json().catch(() => ({}));
  await marcarVistos(typeof k === "string" ? k : undefined);
  return Response.json({ ok: true });
}

export async function DELETE() {
  const deny = await requireAdmin(); if (deny) return deny;
  await borrarCambios();
  return Response.json({ ok: true });
}
