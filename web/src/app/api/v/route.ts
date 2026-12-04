import { registrarLatido, salir } from "@/lib/visitas";

export const dynamic = "force-dynamic";

// Latido del visitante (cada ~25 s mientras la pestaña está abierta). Público, sin datos personales.
export async function POST(req: Request) {
  const txt = await req.text();
  if (txt.length > 2000) return new Response(null, { status: 413 });
  let body: Record<string, unknown> = {};
  try { body = JSON.parse(txt); } catch { return new Response(null, { status: 400 }); }
  if (body.salir) salir(String(body.sid || ""));
  else await registrarLatido(req, body as Parameters<typeof registrarLatido>[1]);
  return new Response(null, { status: 204 });
}
