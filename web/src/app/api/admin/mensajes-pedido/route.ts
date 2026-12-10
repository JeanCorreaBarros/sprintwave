import { requireAdmin, sesion } from "@/lib/guard";
import { DIAS, POLITICAS_DEFAULT } from "@/lib/politicas";
import { limpiarMensajes, MENSAJES_DEFAULT } from "@/lib/mensajesPedido";
import { getAjustes, saveAjustes } from "@/lib/store";
import { DOMICILIOS_DEFAULT } from "@/lib/domicilios";
import { idsDomiGratis } from "@/lib/uno1";

export const dynamic = "force-dynamic";

// Plantillas de mensajes para los pedidos (las usa el dueño y los encargados; solo el dueño las edita)
export async function GET() {
  const s = await sesion();
  if (!s) return Response.json({ error: "No autorizado" }, { status: 401 });
  if (s.vendedor) return Response.json({ error: "No tienes permiso para esto" }, { status: 403 });
  const a = await getAjustes();
  const pol = { ...POLITICAS_DEFAULT, ...a.politicas };
  return Response.json({
    mensajes: a.mensajesPedido?.length ? a.mensajesPedido : MENSAJES_DEFAULT,
    datos: { tienda: a.nombre, whatsapp: a.whatsappVisible || a.whatsapp, dia: DIAS[pol.diaPedidos], min: pol.diasMin, max: pol.diasMax,
      domicilios: a.domicilios || DOMICILIOS_DEFAULT, gratisDesde: a.envioGratisDesde || 0,
      // productos (1.1) con domicilio gratis para el cliente
      domiGratis: await idsDomiGratis() },
  });
}

export async function POST(req: Request) {
  const deny = await requireAdmin(); if (deny) return deny;
  const { mensajes } = await req.json().catch(() => ({}));
  const limpio = limpiarMensajes(mensajes);
  await saveAjustes({ mensajesPedido: limpio });
  return Response.json({ mensajes: limpio });
}
