import { requireAdmin } from "@/lib/guard";
import { resumenVivo } from "@/lib/visitas";

export const dynamic = "force-dynamic";

export async function GET() {
  const deny = await requireAdmin(); if (deny) return deny;
  return Response.json(await resumenVivo());
}
