import { getPedido, tokenValido, vistaCliente } from "@/lib/pedidos";

export const dynamic = "force-dynamic";

// El navegador del cliente consulta sus pedidos (id.llave,id.llave…) para ver si la tienda le respondió
export async function GET(req: Request) {
  const raw = (new URL(req.url).searchParams.get("p") || "").split(",").slice(0, 20);
  const out = [];
  for (const par of raw) {
    const [id, t] = par.split(".");
    if (!id || !tokenValido(id, t)) continue;
    const p = await getPedido(id);
    if (p) out.push(vistaCliente(p));
  }
  return Response.json({ pedidos: out }, { headers: { "Cache-Control": "no-store" } });
}
