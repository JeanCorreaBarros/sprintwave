import type { Producto } from "./types";

export const money = (n: number) => "$" + Math.round(n || 0).toLocaleString("es-CO");
export const pct = (p: Pick<Producto, "precio" | "precioAntes">) =>
  p.precioAntes ? Math.round((1 - p.precio / p.precioAntes) * 100) : 0;
export const cap = (s: string) => String(s || "").toLowerCase().replace(/(^|\s|\/)\S/g, (m) => m.toUpperCase());
export const cmTxt = (cm?: number) => (cm ? `${String(cm).replace(".", ",")} cm` : "");
export const norm = (s: string) => String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
export const inStock = (p: Producto) => p.tallas.filter((t) => t.stock > 0);
// api.whatsapp.com conserva bien los emojis (wa.me los daña en WhatsApp Web / escritorio)
export const waUrl = (phone: string, text: string) => `https://api.whatsapp.com/send?phone=${phone}&text=${encodeURIComponent(text)}`;
export const waShareUrl = (text: string) => `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
