import { ipCliente, permitir } from "@/lib/limite";
import { guardarReferenciaCookie } from "@/lib/refVendedor";
import { diasReferencia, firmarReferencia, vendedorActivo } from "@/lib/vendedores";

export const dynamic = "force-dynamic";

/**
 * Público: el cliente abrió la tienda con ?v=ID. Si el vendedor existe y está activo, el servidor firma la referencia,
 * la guarda en una cookie httpOnly y devuelve la misma referencia para la copia en localStorage.
 * Gana el último link: un link nuevo y válido reemplaza al anterior. Un ID falso o de un vendedor inactivo no cambia nada.
 */
export async function POST(req: Request) {
  if (!permitir(`ref:${ipCliente(req)}`, 30, 10 * 60e3)) return Response.json({ ok: false }, { status: 429 });
  const b = await req.json().catch(() => ({}));
  const v = await vendedorActivo(String(b?.v || "").trim().toLowerCase());
  if (!v) return Response.json({ ok: false });
  const dias = await diasReferencia();
  const ref = firmarReferencia(v.id);
  await guardarReferenciaCookie(ref, dias);
  return Response.json({ ok: true, ref, vence: Date.now() + dias * 864e5 });
}
