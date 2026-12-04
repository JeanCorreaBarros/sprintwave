import fs from "node:fs/promises";
import path from "node:path";
import { requireAdmin } from "@/lib/guard";
import { getPedido, listPedidos, PEDIDOS_DIR, savePedido, type EstadoPedido } from "@/lib/pedidos";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const deny = await requireAdmin(); if (deny) return deny;
  const id = new URL(req.url).searchParams.get("id");
  if (id) {
    const p = await getPedido(id.toUpperCase());
    return p ? Response.json({ pedido: p }) : Response.json({ error: "No encontré ese pedido" }, { status: 404 });
  }
  return Response.json({ pedidos: await listPedidos() });
}

const ESTADOS: EstadoPedido[] = ["nuevo", "confirmado", "pagado", "enviado", "entregado", "cancelado"];
export async function PATCH(req: Request) {
  const deny = await requireAdmin(); if (deny) return deny;
  const { id, estado, notaInterna } = await req.json();
  const p = await getPedido(String(id));
  if (!p) return Response.json({ error: "No encontrado" }, { status: 404 });
  if (estado && ESTADOS.includes(estado)) p.estado = estado;
  if (typeof notaInterna === "string") p.notaInterna = notaInterna.slice(0, 500);
  await savePedido(p);
  return Response.json({ pedido: p });
}

export async function DELETE(req: Request) {
  const deny = await requireAdmin(); if (deny) return deny;
  const id = new URL(req.url).searchParams.get("id") || "";
  if (!(await getPedido(id))) return Response.json({ error: "No encontrado" }, { status: 404 });
  await fs.rm(path.join(PEDIDOS_DIR, id + ".json"), { force: true });
  await fs.rm(path.join(PEDIDOS_DIR, id + ".jpg"), { force: true });
  return Response.json({ ok: true });
}
