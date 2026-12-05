import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { conPedido, getPedido, PEDIDOS_DIR, savePedido, uploadToken } from "@/lib/pedidos";

export const dynamic = "force-dynamic";

// El navegador del cliente sube el comprobante (JPG) recién creado, una sola vez y con token firmado
export async function PUT(req: Request, ctx: RouteContext<"/api/pedidos/[id]/imagen">) {
  const { id } = await ctx.params;
  const p = await getPedido(id);
  if (!p) return Response.json({ error: "Pedido no encontrado" }, { status: 404 });
  const tok = req.headers.get("x-token") || "";
  const good = uploadToken(id);
  if (tok.length !== good.length || !crypto.timingSafeEqual(Buffer.from(tok), Buffer.from(good))) return Response.json({ error: "No autorizado" }, { status: 401 });
  if (p.imagen || Date.now() - new Date(p.fecha).getTime() > 15 * 60e3) return Response.json({ error: "Ya no se puede subir" }, { status: 409 });
  // no leer archivos gigantes a la memoria
  if (Number(req.headers.get("content-length") || 0) > 4e6) return Response.json({ error: "Imagen muy grande" }, { status: 413 });
  const buf = Buffer.from(await req.arrayBuffer());
  if (buf.length > 4e6 || buf[0] !== 0xff || buf[1] !== 0xd8) return Response.json({ error: "Imagen no válida" }, { status: 400 });
  await fs.writeFile(path.join(PEDIDOS_DIR, id + ".jpg"), buf);
  await conPedido(id, async () => { const x = await getPedido(id); if (x) await savePedido({ ...x, imagen: true }); });
  return Response.json({ ok: true });
}
