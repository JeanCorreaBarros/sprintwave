import { requireAdmin } from "@/lib/guard";
import { onScan, scanState, startScan } from "@/lib/scanner";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const deny = await requireAdmin(); if (deny) return deny;
  const { url, fuente } = await req.json().catch(() => ({ url: "" }));
  if (!url || !/^(https?:\/\/)?[\w.-]+\.[a-z]{2,}/i.test(url)) return Response.json({ error: "Link no válido" }, { status: 400 });
  const ok = startScan(String(url).trim(), fuente === "t2" ? "t2" : "t1");
  if (!ok) return Response.json({ error: "Ya hay un escaneo en curso: espera a que termine." }, { status: 409 });
  return Response.json({ ok });
}

// Progreso en vivo (Server-Sent Events)
export async function GET(req: Request) {
  const deny = await requireAdmin(); if (deny) return deny;
  const encoder = new TextEncoder();
  let off: (() => void) | undefined;
  let ping: ReturnType<typeof setInterval> | undefined;
  const stream = new ReadableStream({
    start(controller) {
      const send = (s: unknown) => { try { controller.enqueue(encoder.encode(`data: ${JSON.stringify(s)}\n\n`)); } catch {} };
      send(scanState());
      off = onScan(send);
      ping = setInterval(() => { try { controller.enqueue(encoder.encode(": ping\n\n")); } catch {} }, 20000);
      req.signal.addEventListener("abort", () => { off?.(); clearInterval(ping); try { controller.close(); } catch {} });
    },
    cancel() { off?.(); clearInterval(ping); },
  });
  return new Response(stream, { headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-store", Connection: "keep-alive" } });
}
