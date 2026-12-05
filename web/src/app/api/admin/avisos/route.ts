import { requireAdmin } from "@/lib/guard";
import { leerBandeja, marcarLeidos, vaciarBandeja } from "@/lib/adminPush";

export const dynamic = "force-dynamic";

// Campanita del panel (solo el dueño)
export async function GET() {
  const deny = await requireAdmin(); if (deny) return deny;
  const items = await leerBandeja();
  return Response.json({ items: items.slice(0, 80), sinLeer: items.filter((a) => !a.leido).length });
}
// Marcar leído (uno con { id } o todos)
export async function POST(req: Request) {
  const deny = await requireAdmin(); if (deny) return deny;
  const { id } = await req.json().catch(() => ({}));
  await marcarLeidos(typeof id === "string" ? id : undefined);
  return Response.json({ ok: true });
}
export async function DELETE() {
  const deny = await requireAdmin(); if (deny) return deny;
  await vaciarBandeja();
  return Response.json({ ok: true });
}
