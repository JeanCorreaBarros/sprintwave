// Redes sociales de la tienda: se guarda el usuario o el link, y aquí se arma el link final
export type RedId = "instagram" | "facebook" | "tiktok" | "youtube" | "x" | "telegram" | "web";
export type Redes = Partial<Record<Exclude<RedId, "instagram">, string>>;

export const REDES: { id: RedId; nombre: string; ejemplo: string; color: string; base: (u: string) => string }[] = [
  { id: "instagram", nombre: "Instagram", ejemplo: "tuusuario", color: "#E4405F", base: (u) => `https://instagram.com/${u}` },
  { id: "tiktok", nombre: "TikTok", ejemplo: "tuusuario", color: "#000000", base: (u) => `https://www.tiktok.com/@${u}` },
  { id: "facebook", nombre: "Facebook", ejemplo: "tupagina", color: "#1877F2", base: (u) => `https://facebook.com/${u}` },
  { id: "youtube", nombre: "YouTube", ejemplo: "tucanal", color: "#FF0000", base: (u) => `https://youtube.com/@${u}` },
  { id: "x", nombre: "X (Twitter)", ejemplo: "tuusuario", color: "#000000", base: (u) => `https://x.com/${u}` },
  { id: "telegram", nombre: "Telegram", ejemplo: "tucanal", color: "#26A5E4", base: (u) => `https://t.me/${u}` },
  { id: "web", nombre: "Sitio web", ejemplo: "www.tusitio.com", color: "#111111", base: (u) => `https://${u}` },
];

/** Link seguro (solo http/https) a partir de un usuario, @usuario o un link pegado */
export function linkRed(id: RedId, valor: string): string | null {
  const v = (valor || "").trim();
  if (!v) return null;
  const red = REDES.find((r) => r.id === id);
  if (!red) return null;
  if (/^https?:\/\//i.test(v)) {
    try { const u = new URL(v); return u.protocol === "https:" || u.protocol === "http:" ? u.href : null; } catch { return null; }
  }
  if (id === "web") return /^[\w.-]+\.[a-z]{2,}(\/[\w\-./?=&%#]*)?$/i.test(v) ? red.base(v) : null;
  const u = v.replace(/^@/, "").replace(/\/+$/, "");
  return /^[\w.\-]{1,60}$/.test(u) ? red.base(u) : null;
}

/** Lo que se ve debajo del ícono: @usuario o el dominio */
export function etiquetaRed(id: RedId, valor: string) {
  const l = linkRed(id, valor);
  if (!l) return "";
  try {
    const u = new URL(l);
    if (id === "web") return u.host.replace(/^www\./, "");
    const ult = u.pathname.split("/").filter(Boolean).pop() || u.host;
    return ult.startsWith("@") ? ult : "@" + ult;
  } catch { return ""; }
}

/** Limpia lo que llega del panel */
export function limpiarRedes(v: unknown): Redes {
  const out: Redes = {};
  if (v && typeof v === "object")
    for (const r of REDES) {
      if (r.id === "instagram") continue;
      const x = (v as Record<string, unknown>)[r.id];
      if (typeof x === "string" && x.trim()) out[r.id] = x.replace(/[\u0000-\u001f]/g, "").trim().slice(0, 200);
    }
  return out;
}
