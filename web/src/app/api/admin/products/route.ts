import { requireAdmin } from "@/lib/guard";
import { getProductosPrivados } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const deny = await requireAdmin(); if (deny) return deny;
  return Response.json(await getProductosPrivados());
}
