import { vapid } from "@/lib/push";

export const dynamic = "force-dynamic";

// Llave pública para que el navegador se suscriba a las notificaciones
export async function GET() {
  return Response.json({ key: (await vapid()).publicKey });
}
