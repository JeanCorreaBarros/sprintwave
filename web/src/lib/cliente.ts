// Datos del cliente para el envío: obligatorios y validados igual en el navegador y en el servidor.

export type Cliente = { nombre: string; celular: string; ciudad: string; direccion: string; nota: string };
export type CampoCliente = keyof Cliente;

/** Campos que sí son obligatorios */
export const REQUERIDOS = 4;
export const CLIENTE_VACIO: Cliente = { nombre: "", celular: "", ciudad: "", direccion: "", nota: "" };

export const CAMPOS: { k: CampoCliente; label: string; ph: string; ac: string; tipo?: "tel"; opcional?: boolean }[] = [
  { k: "nombre", label: "Nombre completo", ph: "Ej: Laura Gómez", ac: "name" },
  { k: "celular", label: "Celular (WhatsApp)", ph: "Ej: 300 123 4567", ac: "tel", tipo: "tel" },
  { k: "ciudad", label: "Ciudad", ph: "Ej: Popayán", ac: "address-level2" },
  { k: "direccion", label: "Dirección y barrio", ph: "Ej: Cra 5 #10-20, barrio Centro", ac: "street-address" },
  { k: "nota", label: "Nota", ph: "Ej: horario de entrega, es para regalo…", ac: "off", opcional: true },
];

const MAX: Record<CampoCliente, number> = { nombre: 80, celular: 20, ciudad: 60, direccion: 160, nota: 200 };

/** Celular colombiano: deja solo 10 dígitos que empiezan por 3 (acepta +57, espacios y guiones) */
export function normalizarCelular(v: string) {
  let d = String(v || "").replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("57")) d = d.slice(2);
  return d;
}
export const celularVisible = (v: string) => { const d = normalizarCelular(v); return d.length === 10 ? `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}` : v; };

/** Devuelve un mensaje por cada campo con problema (vacío = todo bien) */
export function validarCliente(c: Partial<Cliente>): Partial<Record<CampoCliente, string>> {
  const e: Partial<Record<CampoCliente, string>> = {};
  const t = (k: CampoCliente) => String(c[k] ?? "").trim();
  if (t("nombre").replace(/[^a-záéíóúñü]/gi, "").length < 3) e.nombre = "Escribe tu nombre";
  if (!/^3\d{9}$/.test(normalizarCelular(t("celular")))) e.celular = "Escribe un celular de 10 dígitos (ej: 300 123 4567)";
  if (t("ciudad").length < 3) e.ciudad = "Escribe tu ciudad";
  if (t("direccion").length < 6) e.direccion = "Escribe tu dirección completa con barrio";
  return e;
}

/** Limpia los datos antes de guardarlos */
export function limpiarCliente(c: Partial<Record<string, unknown>>): Cliente {
  const clip = (k: CampoCliente) => String(c[k] ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, MAX[k]);
  return { nombre: clip("nombre"), celular: normalizarCelular(clip("celular")), ciudad: clip("ciudad"), direccion: clip("direccion"), nota: clip("nota") };
}
