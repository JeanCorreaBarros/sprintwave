import { clienteToken, crearPedido, uploadToken } from "@/lib/pedidos";
import { ipCliente, permitir } from "@/lib/limite";
import { registrarCliente } from "@/lib/clientes";
import { contarPedido } from "@/lib/visitas";
import { avisarAdmin } from "@/lib/adminPush";
import { money } from "@/lib/format";
import { dispositivoRuleta } from "@/lib/ruletaCookie";
import { referenciaCookie } from "@/lib/refVendedor";
import { vendedorDeLaVisita } from "@/lib/vendedores";

export const dynamic = "force-dynamic";


// Público: el cliente crea su pedido. Precios y stock se recalculan en el servidor.
export async function POST(req: Request) {
  // límites: 10 pedidos por persona y 60 en total cada 10 minutos (frena bots que inventan IPs)
  const ip = ipCliente(req);
  if (!permitir(`ped:${ip}`, 10, 10 * 60e3)) return Response.json({ error: "Demasiados pedidos seguidos. Intenta en unos minutos." }, { status: 429 });
  if (!permitir("ped:total", 60, 10 * 60e3)) return Response.json({ error: "Estamos recibiendo muchos pedidos. Intenta en unos minutos o escríbenos por WhatsApp." }, { status: 429 });
  if (Number(req.headers.get("content-length") || 0) > 20000) return Response.json({ error: "Pedido no válido" }, { status: 413 });
  try {
    const body = await req.json().catch(() => ({}));
    // el navegador del premio sale de la cookie del servidor, nunca del cuerpo del pedido
    // vendedor: solo de referencias FIRMADAS por el servidor (cookie httpOnly y su copia en localStorage), vigentes y de vendedores activos.
    // Un "vendedor" escrito a mano en el cuerpo se ignora.
    const vendedor = await vendedorDeLaVisita([await referenciaCookie(), body?.ref]);
    const { pedido, avisoPremio } = await crearPedido(body, await dispositivoRuleta(), vendedor);
    contarPedido().catch(() => {});
    registrarCliente(pedido).catch(() => {});
    avisarAdmin("pedidos", `🛍️ Nuevo pedido #${pedido.id} · ${money(pedido.total)}`,
      `${pedido.cliente.nombre || "Cliente"}${pedido.cliente.ciudad ? " (" + pedido.cliente.ciudad + ")" : ""} · ${pedido.pares} ${pedido.catalogo && pedido.catalogo !== "tenis" ? `artículo${pedido.pares > 1 ? "s" : ""} · ${pedido.catalogo}` : `par${pedido.pares > 1 ? "es" : ""}`}`, "/admin/pedidos");
    // el código del premio no vuelve al navegador dentro del pedido
    const { premio, vendedor: _v, vendedorOrigen: _o, ...resto } = pedido;
    const publico = { ...resto, premio: premio ? { texto: premio.texto, tipo: premio.tipo, valor: premio.valor, descuento: premio.descuento } : undefined };
    return Response.json({ pedido: publico, avisoPremio, token: uploadToken(pedido.id), clave: clienteToken(pedido.id) });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}
