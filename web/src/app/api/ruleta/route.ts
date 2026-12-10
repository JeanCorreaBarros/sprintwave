import { ipCliente, permitir } from "@/lib/limite";
import { configRuleta, estadoPremio, girar, proximoGiro } from "@/lib/ruletaServer";
import { dispositivoRuleta } from "@/lib/ruletaCookie";
import { ruletaLista } from "@/lib/ruleta";

export const dynamic = "force-dynamic";
const noCache = { "Cache-Control": "no-store" };

// Público: ¿puede girar? y ¿sigue vigente su premio? (?c=codigo). Nunca devuelve los pesos.
export async function GET(req: Request) {
  const ip = ipCliente(req);
  if (!permitir(`rulg:${ip}`, 60, 60e3)) return Response.json({ error: "Demasiadas consultas" }, { status: 429 });
  const cfg = await configRuleta();
  if (!ruletaLista(cfg)) return Response.json({ activa: false, proximo: 0, premio: null }, { headers: noCache });
  const disp = await dispositivoRuleta(true);
  const c = new URL(req.url).searchParams.get("c");
  const [proximo, premio] = await Promise.all([proximoGiro(disp, ip), c ? estadoPremio(c, disp) : null]);
  return Response.json({ activa: true, proximo, premio }, { headers: noCache });
}

// Público: girar. El servidor sortea con los pesos guardados y responde la casilla; el navegador solo anima hasta ella.
// Regla: un giro por navegador O por IP en el periodo que configures (o una sola vez para siempre).
export async function POST(req: Request) {
  const ip = ipCliente(req);
  if (!permitir(`rul:${ip}`, 6, 10 * 60e3)) return Response.json({ error: "Demasiados intentos. Espera unos minutos." }, { status: 429 });
  if (!permitir("rul:total", 300, 10 * 60e3)) return Response.json({ error: "La ruleta está muy ocupada. Intenta en unos minutos." }, { status: 429 });
  const r = await girar(await dispositivoRuleta(true), ip);
  if (!r.ok) return Response.json({ error: r.error, proximo: r.proximo ?? 0 }, { status: r.proximo ? 429 : 403, headers: noCache });
  return Response.json({ indice: r.indice, texto: r.texto, premio: r.premio, proximo: r.proximo }, { headers: noCache });
}
