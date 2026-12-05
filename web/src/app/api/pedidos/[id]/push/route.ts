import { getPedido, savePedido, tokenValido } from "@/lib/pedidos";

export const dynamic = "force-dynamic";

// Guarda la suscripción de notificaciones del navegador del cliente para este pedido
export async function POST(req: Request, ctx: RouteContext<"/api/pedidos/[id]/push">) {
  const { id } = await ctx.params;
  const { t, sub } = await req.json().catch(() => ({}));
  if (!tokenValido(id, t)) return Response.json({ error: "No autorizado" }, { status: 401 });
  const p = await getPedido(id);
  if (!p) return Response.json({ error: "No encontrado" }, { status: 404 });
  const endpoint = String(sub?.endpoint || "");
  const keys = { p256dh: String(sub?.keys?.p256dh || ""), auth: String(sub?.keys?.auth || "") };
  if (!/^https:\/\/[\w.-]+\//.test(endpoint) || endpoint.length > 1000 || !keys.p256dh || !keys.auth || keys.p256dh.length > 200 || keys.auth.length > 100) {
    return Response.json({ error: "Suscripción no válida" }, { status: 400 });
  }
  const push = [...(p.push || []).filter((s) => s.endpoint !== endpoint), { endpoint, keys }].slice(-3);
  await savePedido({ ...p, push });
  return Response.json({ ok: true });
}
