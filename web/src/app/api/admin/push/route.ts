import { requireAdmin } from "@/lib/guard";
import { pushValido } from "@/lib/pushHosts";
import { enviarAdmin, prefsDe, quitarAdmin, suscribirAdmin, type Prefs } from "@/lib/adminPush";

export const dynamic = "force-dynamic";

const valida = (sub: { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } } | undefined) =>
  !!sub && typeof sub.endpoint === "string" && pushValido(sub.endpoint) &&
  typeof sub.keys?.p256dh === "string" && typeof sub.keys?.auth === "string";
const limpiarPrefs = (p: unknown): Partial<Prefs> => {
  const o = (p || {}) as Record<string, unknown>, r: Partial<Prefs> = {};
  for (const k of ["pedidos", "mensajes", "visitantes", "precios"] as const) if (typeof o[k] === "boolean") r[k] = o[k] as boolean;
  return r;
};

// ¿Este dispositivo recibe avisos? (por endpoint)
export async function GET(req: Request) {
  const deny = await requireAdmin(); if (deny) return deny;
  const ep = new URL(req.url).searchParams.get("endpoint") || "";
  return Response.json({ prefs: ep ? await prefsDe(ep) : null });
}

// Activar o cambiar preferencias
export async function POST(req: Request) {
  const deny = await requireAdmin(); if (deny) return deny;
  const { sub, prefs, prueba } = await req.json().catch(() => ({}));
  if (prueba) {
    const r = await enviarAdmin("pedidos", "🔔 Notificación de prueba", "Si ves esto, los avisos de pedidos, mensajes y precios te llegarán aquí.", "/admin", false);
    return Response.json(r);
  }
  if (!valida(sub)) return Response.json({ error: "Suscripción no válida" }, { status: 400 });
  const ua = req.headers.get("user-agent") || "";
  const disp = /iphone|ipad/i.test(ua) ? "iPhone" : /android/i.test(ua) ? "Android" : /mac/i.test(ua) ? "Mac" : /windows/i.test(ua) ? "Windows" : "Otro";
  return Response.json({ prefs: await suscribirAdmin({ endpoint: sub.endpoint, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth } }, disp, limpiarPrefs(prefs)) });
}

export async function DELETE(req: Request) {
  const deny = await requireAdmin(); if (deny) return deny;
  const { endpoint } = await req.json().catch(() => ({}));
  if (typeof endpoint === "string") await quitarAdmin(endpoint);
  return Response.json({ ok: true });
}
