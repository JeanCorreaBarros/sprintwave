import { requireVendedor } from "@/lib/guard";
import { getTienda } from "@/lib/catalogos";
import { listPedidos } from "@/lib/pedidos";
import { urlSitio } from "@/lib/sitio";
import { diasReferencia } from "@/lib/vendedores";

export const dynamic = "force-dynamic";

/**
 * Lo que ve un vendedor conectado: los productos y ajustes PÚBLICOS de la tienda (lo mismo que ve cualquier cliente:
 * nunca costos, proveedor, márgenes ni el % mayorista) y un resumen de SUS ventas.
 */
export async function GET() {
  const { deny, s } = await requireVendedor(); if (deny) return deny;
  const [t, pedidos, sitio, dias] = await Promise.all([getTienda("tenis"), listPedidos(), urlSitio(), diasReferencia()]);
  const ventas = pedidos.filter((p) => p.vendedor === s.vendedor).map((p) => ({
    id: p.id, fecha: p.fecha, estado: p.estado, total: p.total, pares: p.pares,
    // del cliente solo el primer nombre y la ciudad
    cliente: `${(p.cliente.nombre || "").split(" ")[0]}${p.cliente.ciudad ? " · " + p.cliente.ciudad : ""}`,
    productos: p.items.map((i) => `${i.nombre} T${i.talla}${i.qty > 1 ? " x" + i.qty : ""}`).join(", "),
  }));
  return Response.json({
    vendedor: { id: s.vendedor, nombre: s.nombre, usuario: s.usuario }, dias, sitio,
    ajustes: t?.ajustes || null,
    productos: (t?.productos || []).filter((p) => p.disponible),
    ventas,
  });
}
