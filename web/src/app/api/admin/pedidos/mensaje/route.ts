import { puedeVer, sesion } from "@/lib/guard";
import { conPedido, getPedido, savePedido } from "@/lib/pedidos";
import { notificarCliente } from "@/lib/push";
import { getAjustes } from "@/lib/store";

export const dynamic = "force-dynamic";

// La tienda responde al cliente: queda en el chat del pedido y le llega notificación si la activó
export async function POST(req: Request) {
  const s = await sesion(); if (!s) return Response.json({ error: "No autorizado" }, { status: 401 });
  const { id, texto } = await req.json().catch(() => ({}));
  const msg = String(texto || "").replace(/[\u0000-\u0008\u000b-\u001f]/g, "").trim().slice(0, 1000);
  if (!msg) return Response.json({ error: "Escribe un mensaje" }, { status: 400 });
  const r = await conPedido(String(id || ""), async () => {
    const p = await getPedido(String(id || ""));
    if (!p || !puedeVer(s, p.catalogo || "tenis")) return null;
    const mensajes = [...(p.mensajes || []), { de: "tienda" as const, texto: msg, fecha: new Date().toISOString() }];
    const nuevo = { ...p, mensajes, leidoTienda: mensajes.length };
    await savePedido(nuevo);
    return { p, nuevo };
  });
  if (!r) return Response.json({ error: "Pedido no encontrado" }, { status: 404 });
  const { p, nuevo } = r;
  const a = await getAjustes();
  const notificados = await notificarCliente(nuevo, msg, a.nombre, a.logo?.split("?")[0]).catch(() => 0);
  const { push, ...limpio } = (await getPedido(p.id)) || nuevo;
  return Response.json({ pedido: { ...limpio, notificaciones: (push || []).length }, notificados });
}
