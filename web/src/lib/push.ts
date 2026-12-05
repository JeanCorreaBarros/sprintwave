import "server-only";
import { escribirSeguro } from "./archivo";
import fs from "node:fs/promises";
import path from "node:path";
import webpush from "web-push";
import { DATA_DIR } from "./store";
import { clienteToken, savePedido, type Pedido, conPedido, getPedido } from "./pedidos";

// Llaves VAPID de las notificaciones: se crean solas la primera vez y se guardan en data/ (no van al repositorio)
const FILE = path.join(DATA_DIR, "vapid.json");
let cache: { publicKey: string; privateKey: string } | null = null;

export async function vapid() {
  if (cache) return cache;
  try { cache = JSON.parse(await fs.readFile(FILE, "utf8")); }
  catch {
    cache = webpush.generateVAPIDKeys();
    await fs.mkdir(DATA_DIR, { recursive: true });
    await escribirSeguro(FILE, JSON.stringify(cache));
  }
  return cache!;
}

/** Avisa al cliente en su celular/PC que la tienda le respondió. Borra suscripciones vencidas. */
export async function notificarCliente(p: Pedido, texto: string, tienda: string, icono = "") {
  if (!p.push?.length) return 0;
  const k = await vapid();
  const payload = JSON.stringify({
    title: `${tienda} te respondió 💬`,
    body: `Pedido #${p.id}: ${texto.slice(0, 120)}`,
    url: `/pedido/${p.id}?t=${clienteToken(p.id)}#chat`,
    tag: `pedido-${p.id}`,
    icon: icono || "/favicon.ico",
  });
  let enviados = 0;
  const vivas = [];
  for (const sub of p.push) {
    try {
      await webpush.sendNotification(sub, payload, { vapidDetails: { subject: "mailto:avisos@example.com", publicKey: k.publicKey, privateKey: k.privateKey }, TTL: 60 * 60 * 24 * 3 });
      enviados++; vivas.push(sub);
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code !== 404 && code !== 410) vivas.push(sub); // 404/410 = el cliente quitó el permiso
    }
  }
  if (vivas.length !== p.push.length) {
    // se vuelve a leer el pedido para no borrar mensajes que llegaron mientras tanto
    const vivos = new Set(vivas.map((s) => s.endpoint));
    await conPedido(p.id, async () => { const x = await getPedido(p.id); if (x) await savePedido({ ...x, push: (x.push || []).filter((s) => vivos.has(s.endpoint)) }); });
  }
  return enviados;
}
