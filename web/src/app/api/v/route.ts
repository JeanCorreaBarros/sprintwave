import { registrarLatido, salir } from "@/lib/visitas";
import { ipCliente, permitir } from "@/lib/limite";

export const dynamic = "force-dynamic";

// Latido del visitante (cada ~25 s mientras la pestaña está abierta). La IP y la bolsa solo se tienen en memoria mientras está conectado.
export async function POST(req: Request) {
  const txt = await req.text();
  if (txt.length > 4000) return new Response(null, { status: 413 });
  // un navegador manda ~2 latidos por minuto: 40 por minuto ya es abuso
  if (!permitir(`v:${ipCliente(req)}`, 40, 60e3)) return new Response(null, { status: 429 });
  let body: Record<string, unknown> = {};
  try { body = JSON.parse(txt); } catch { return new Response(null, { status: 400 }); }
  if (body.salir) salir(String(body.sid || ""));
  else await registrarLatido(req, body as Parameters<typeof registrarLatido>[1]);
  return new Response(null, { status: 204 });
}
