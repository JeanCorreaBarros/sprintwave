import fs from "node:fs/promises";
import path from "node:path";
import { puedeVer, sesion } from "@/lib/guard";
import { conPedido, getPedido, listPedidos, PEDIDOS_DIR, savePedido, type EstadoPedido } from "@/lib/pedidos";
import { limpiarCliente } from "@/lib/cliente";
import { registrarCliente } from "@/lib/clientes";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const s = await sesion(); if (!s) return Response.json({ error: "No autorizado" }, { status: 401 });
  const id = new URL(req.url).searchParams.get("id");
  if (id) {
    const p = await getPedido(id.toUpperCase());
    return p && puedeVer(s, p.catalogo || "tenis") ? Response.json({ pedido: { ...p, push: undefined, notificaciones: (p.push || []).length } }) : Response.json({ error: "No encontré ese pedido" }, { status: 404 });
  }
  // Las suscripciones push no salen del servidor: solo cuántas tiene
  return Response.json({ pedidos: (await listPedidos()).filter((x) => puedeVer(s, x.catalogo || "tenis")).map(({ push, ...x }) => ({ ...x, notificaciones: (push || []).length })) });
}

const ESTADOS: EstadoPedido[] = ["nuevo", "confirmado", "pagado", "enviado", "entregado", "cancelado"];
export async function PATCH(req: Request) {
  const s = await sesion(); if (!s) return Response.json({ error: "No autorizado" }, { status: 401 });
  const { id, estado, notaInterna, leido, cliente } = await req.json().catch(() => ({}));
  return conPedido(String(id), async () => {
  const p = await getPedido(String(id));
  if (!p || !puedeVer(s, p.catalogo || "tenis")) return Response.json({ error: "No encontrado" }, { status: 404 });
  if (estado && ESTADOS.includes(estado)) p.estado = estado;
  if (typeof notaInterna === "string") p.notaInterna = notaInterna.slice(0, 500);
  if (leido) p.leidoTienda = (p.mensajes || []).length;
  // corregir los datos del cliente (nombre, celular, dirección…)
  if (cliente && typeof cliente === "object") p.cliente = limpiarCliente({ ...p.cliente, ...cliente });
  await savePedido(p);
  if (cliente && typeof cliente === "object") await registrarCliente(p).catch(() => {});
  return Response.json({ ok: true });
  });
}

export async function DELETE(req: Request) {
  const s = await sesion(); if (!s) return Response.json({ error: "No autorizado" }, { status: 401 });
  const id = new URL(req.url).searchParams.get("id") || "";
  const p = await getPedido(id);
  if (!p || !puedeVer(s, p.catalogo || "tenis")) return Response.json({ error: "No encontrado" }, { status: 404 });
  await fs.rm(path.join(PEDIDOS_DIR, id + ".json"), { force: true });
  await fs.rm(path.join(PEDIDOS_DIR, id + ".jpg"), { force: true });
  return Response.json({ ok: true });
}
