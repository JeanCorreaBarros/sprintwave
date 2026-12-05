import { conPedido, getPedido, savePedido, tokenValido, vistaCliente } from "@/lib/pedidos";
import { avisarAdmin } from "@/lib/adminPush";
import { ipCliente, permitir } from "@/lib/limite";

export const dynamic = "force-dynamic";

async function abrir(ctx: RouteContext<"/api/pedidos/[id]/chat">, t: unknown) {
  const { id } = await ctx.params;
  if (!tokenValido(id, t)) return null;
  return getPedido(id);
}

// El cliente responde a la tienda desde su navegador (sin registrarse: su llave es la del pedido)
export async function POST(req: Request, ctx: RouteContext<"/api/pedidos/[id]/chat">) {
  if (!permitir(`chat:${ipCliente(req)}`, 30, 10 * 60e3)) return Response.json({ error: "Enviaste muchos mensajes. Escríbenos por WhatsApp." }, { status: 429 });
  const { t, texto } = await req.json().catch(() => ({}));
  const { id } = await ctx.params;
  return conPedido(id, async () => {
  const p = await abrir(ctx, t);
  if (!p) return Response.json({ error: "No autorizado" }, { status: 401 });
  const msg = String(texto || "").replace(/[\u0000-\u0008\u000b-\u001f]/g, "").trim().slice(0, 600);
  if (!msg) return Response.json({ error: "Escribe un mensaje" }, { status: 400 });
  const mensajes = p.mensajes || [];
  const hora = mensajes.filter((m) => m.de === "cliente" && Date.now() - new Date(m.fecha).getTime() < 3600e3).length;
  if (hora >= 20 || mensajes.length >= 300) return Response.json({ error: "Enviaste muchos mensajes. Escríbenos por WhatsApp." }, { status: 429 });
  mensajes.push({ de: "cliente", texto: msg, fecha: new Date().toISOString() });
  const nuevo = { ...p, mensajes, leidoCliente: mensajes.length };
  await savePedido(nuevo);
  avisarAdmin("mensajes", `💬 ${p.cliente.nombre || "Un cliente"} escribió · #${p.id}`, msg.slice(0, 140), "/admin/pedidos");
  return Response.json(vistaCliente(nuevo));
  });
}

// Marca como leídos los mensajes de la tienda
export async function PATCH(req: Request, ctx: RouteContext<"/api/pedidos/[id]/chat">) {
  const { t } = await req.json().catch(() => ({}));
  const { id } = await ctx.params;
  return conPedido(id, async () => {
  const p = await abrir(ctx, t);
  if (!p) return Response.json({ error: "No autorizado" }, { status: 401 });
  const nuevo = { ...p, leidoCliente: (p.mensajes || []).length };
  await savePedido(nuevo);
  return Response.json(vistaCliente(nuevo));
  });
}
