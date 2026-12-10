import { requireAdmin } from "@/lib/guard";
import { reiniciarGiros, resumenRuleta } from "@/lib/ruletaServer";

export const dynamic = "force-dynamic";

// Panel (solo el dueño): giros, premios ganados, usados y vigentes
export async function GET() {
  const deny = await requireAdmin(); if (deny) return deny;
  return Response.json(await resumenRuleta());
}

// Panel (solo el dueño): reiniciar los giros para una nueva campaña
export async function POST(req: Request) {
  const deny = await requireAdmin(); if (deny) return deny;
  const body = await req.json().catch(() => ({}));
  if (body?.accion !== "reiniciar") return Response.json({ error: "Acción no válida" }, { status: 400 });
  await reiniciarGiros();
  return Response.json(await resumenRuleta());
}
