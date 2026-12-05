import { clienteToken, crearPedido, uploadToken } from "@/lib/pedidos";
import { registrarCliente } from "@/lib/clientes";
import { contarPedido } from "@/lib/visitas";
import { avisarAdmin } from "@/lib/adminPush";
import { money } from "@/lib/format";

export const dynamic = "force-dynamic";

const hits = new Map<string, number[]>();

// Público: el cliente crea su pedido. Precios y stock se recalculan en el servidor.
export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] || "local";
  const now = Date.now();
  const h = (hits.get(ip) || []).filter((t) => now - t < 10 * 60e3);
  if (h.length >= 10) return Response.json({ error: "Demasiados pedidos seguidos. Intenta en unos minutos." }, { status: 429 });
  h.push(now); hits.set(ip, h);
  try {
    const body = await req.json();
    const pedido = await crearPedido(body);
    contarPedido().catch(() => {});
    registrarCliente(pedido).catch(() => {});
    avisarAdmin("pedidos", `🛍️ Nuevo pedido #${pedido.id} · ${money(pedido.total)}`,
      `${pedido.cliente.nombre || "Cliente"}${pedido.cliente.ciudad ? " (" + pedido.cliente.ciudad + ")" : ""} · ${pedido.pares} ${pedido.catalogo && pedido.catalogo !== "tenis" ? `artículo${pedido.pares > 1 ? "s" : ""} · ${pedido.catalogo}` : `par${pedido.pares > 1 ? "es" : ""}`}`, "/admin/pedidos");
    return Response.json({ pedido, token: uploadToken(pedido.id), clave: clienteToken(pedido.id) });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}
