import fs from "node:fs/promises";
import path from "node:path";
import { DATA_DIR } from "@/lib/store";

export const dynamic = "force-dynamic";

const MIME: Record<string, string> = { ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".svg": "image/svg+xml" };

// Sirve solo fotos de productos, imágenes IA y el logo (nunca los JSON privados)
export async function GET(_req: Request, ctx: RouteContext<"/media/[...path]">) {
  const parts = (await ctx.params).path;
  const rel = parts.join("/");
  const allowed = /^(img|img2|ai|hero|u11)\/[\w.-]+\.(webp|png|jpe?g)$/i.test(rel) || /^cat\/[a-z0-9-]+\/[\w.-]+\.(webp|png|jpe?g)$/i.test(rel) || /^(logo|mascota)\.(png|jpe?g|webp|svg)$/i.test(rel);
  if (!allowed) return new Response("No encontrado", { status: 404 });
  const file = path.join(DATA_DIR, rel);
  try {
    const buf = await fs.readFile(file);
    return new Response(new Uint8Array(buf), {
      headers: {
        "Content-Type": MIME[path.extname(file).toLowerCase()] || "application/octet-stream",
        "X-Content-Type-Options": "nosniff",
        // un SVG nunca puede ejecutar código aunque lo abran directo
        ...(rel.toLowerCase().endsWith(".svg") ? { "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox" } : {}),
        "Cache-Control": (rel.startsWith("img/") || rel.startsWith("img2/") || rel.startsWith("cat/") || rel.startsWith("u11/")) ? "public, max-age=604800, immutable" : "public, max-age=60",
      },
    });
  } catch {
    return new Response("No encontrado", { status: 404 });
  }
}
