import fs from "node:fs/promises";
import path from "node:path";
import { puedeVer, sesion } from "@/lib/guard";
import { conPedido, getPedido, listPedidos, PEDIDOS_DIR, savePedido, type EstadoPedido } from "@/lib/pedidos";
import { limpiarCliente } from "@/lib/cliente";
import { registrarCliente } from "@/lib/clientes";
import { getVendedores } from "@/lib/vendedores";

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
  const { id, estado, notaInterna, leido, cliente, vendedor } = await req.json().catch(() => ({}));
  // reasignar el vendedor de un pedido: solo el dueño, y solo a un vendedor que exista ("" = sin vendedor)
  if (vendedor !== undefined) {
    if (!s.master) return Response.json({ error: "Solo el dueño puede reasignar el vendedor" }, { status: 403 });
    if (vendedor !== "" && !(await getVendedores()).some((v) => v.id === vendedor)) return Response.json({ error: "Ese vendedor no existe" }, { status: 400 });
  }
  return conPedido(String(id), async () => {
  const p = await getPedido(String(id));
  if (!p || !puedeVer(s, p.catalogo || "tenis")) return Response.json({ error: "No encontrado" }, { status: 404 });
  if (estado && ESTADOS.includes(estado)) p.estado = estado;
  if (typeof notaInterna === "string") p.notaInterna = notaInterna.slice(0, 500);
  if (vendedor !== undefined) {
    if (vendedor) { p.vendedor = vendedor; p.vendedorOrigen = "manual"; }
    else { delete p.vendedor; delete p.vendedorOrigen; }
  }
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
