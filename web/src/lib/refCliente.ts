"use client";

// Copia en el navegador de la referencia FIRMADA del link del vendedor (el original vive en una cookie httpOnly).
// Sirve si el navegador borra la cookie. El servidor revisa la firma, la vigencia y que el vendedor siga activo.
const CLAVE = "ref-vendedor";

export function leerRefLocal(): string | undefined {
  try {
    const g = JSON.parse(localStorage.getItem(CLAVE) || "null") as { ref: string; vence: number } | null;
    if (g?.ref && g.vence > Date.now()) return g.ref;
    if (g) localStorage.removeItem(CLAVE);
  } catch {}
  return undefined;
}

/** Si la URL trae ?v=ID: el servidor lo valida y guarda la referencia (gana el último link válido). Luego se quita de la URL. */
export async function capturarRefVendedor() {
  const u = new URL(location.href);
  const v = u.searchParams.get("v");
  if (!v) return;
  u.searchParams.delete("v");
  history.replaceState(history.state, "", u.pathname + u.search + u.hash);
  if (!/^[a-zA-Z0-9]{6}$/.test(v)) return;
  try {
    const r = await fetch("/api/ref", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ v }) });
    const j = await r.json();
    if (j.ok && j.ref) localStorage.setItem(CLAVE, JSON.stringify({ ref: j.ref, vence: j.vence }));
  } catch {}
}
