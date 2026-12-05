import "server-only";
import { headers } from "next/headers";

/** Dirección pública de la tienda (SITE_URL en el servidor, o la que llega en la petición) */
export async function urlSitio() {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/+$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") || h.get("host") || "localhost:3000";
  const proto = h.get("x-forwarded-proto") || (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}
