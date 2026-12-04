import fs from "node:fs/promises";
import path from "node:path";
import { idValido, PEDIDOS_DIR } from "@/lib/pedidos";

export const dynamic = "force-dynamic";

// Imagen del comprobante (también es la vista previa que muestra WhatsApp)
export async function GET(_req: Request, ctx: RouteContext<"/pedido/[id]/imagen">) {
  const { id } = await ctx.params;
  if (!idValido(id)) return new Response("No encontrado", { status: 404 });
  try {
    const buf = await fs.readFile(path.join(PEDIDOS_DIR, id + ".jpg"));
    return new Response(new Uint8Array(buf), { headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=3600", "Content-Disposition": `inline; filename="pedido-${id}.jpg"` } });
  } catch {
    return new Response("No encontrado", { status: 404 });
  }
}
