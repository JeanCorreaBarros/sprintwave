// Motor de precios: convierte el precio de la tienda proveedora en TU precio de venta.
// Se usa en el servidor (catálogo público) y en el panel (vista previa).
import type { Producto, Talla } from "./types";

/** Qué hacer con el descuento que trae la tienda */
export type PoliticaPromo =
  | { modo: "mantener" }                 // igual que la tienda
  | { modo: "quitar" }                   // vender a precio lleno
  | { modo: "reducir"; valor: number }   // dar solo el X% del descuento de la tienda
  | { modo: "propio"; valor: number };   // tu propio % de descuento sobre el precio lleno

export type ReglaPrecio = {
  id: string;
  activa: boolean;
  criterio: "precio" | "rango" | "marca" | "todos";
  valor?: number;   // precio exacto o "desde"
  hasta?: number;   // para rango
  marca?: string;
  /** solo para los productos de esta tienda proveedora (vacío = todas) */
  fuente?: "t1" | "t2";
  tipo: "fijo" | "pct";
  monto: number;    // +10000 o +10 (%) · puede ser negativo
};

export type AjusteProducto = {
  tipo?: "fijo" | "pct";
  monto?: number;          // si está, reemplaza a las reglas generales
  precioFijo?: number;     // precio final exacto (ignora reglas)
  promo?: PoliticaPromo;   // reemplaza la política general
};

export type ConfigPrecios = {
  reglasPrecio: ReglaPrecio[];
  preciosProducto: Record<string, AjusteProducto>;
  politicaPromo: PoliticaPromo;
  redondeo: number; // 0 = sin redondeo; 1000 = a miles
};

export const PRECIOS_DEFAULT: ConfigPrecios = {
  reglasPrecio: [],
  preciosProducto: {},
  politicaPromo: { modo: "mantener" },
  redondeo: 0,
};

const round = (n: number, r: number) => (r > 0 ? Math.round(n / r) * r : Math.round(n));

/** ¿Qué regla aplica? Se toma la última regla activa que coincida (las de abajo mandan). */
export function reglaPara(p: Pick<Producto, "precio" | "marca"> & { id?: string; fuente?: "t1" | "t2" }, reglas: ReglaPrecio[]) {
  const tienda = p.fuente || (p.id?.startsWith("t2-") ? "t2" : "t1");
  let hit: ReglaPrecio | undefined;
  for (const r of reglas) {
    if (!r.activa) continue;
    if (r.fuente && tienda !== r.fuente) continue;
    const ok =
      r.criterio === "todos" ||
      (r.criterio === "precio" && p.precio === r.valor) ||
      (r.criterio === "rango" && p.precio >= (r.valor ?? 0) && p.precio <= (r.hasta ?? Infinity)) ||
      (r.criterio === "marca" && r.marca && p.marca.toLowerCase() === r.marca.toLowerCase());
    if (ok) hit = r;
  }
  return hit;
}

export type Desglose = {
  tienda: number;          // lo que cobra la tienda hoy (base de tu costo)
  tiendaLleno: number;     // precio lleno de la tienda (sin promo)
  venta: number;           // lo que paga tu cliente
  antes: number | null;    // precio tachado que ve el cliente
  ajuste: number;          // $ sumado por reglas/ajustes
  origen: string;          // explicación corta
};

function precioTalla(t: Pick<Talla, "precio" | "precioAntes">, p: Pick<Producto, "id" | "precio" | "marca">, c: ConfigPrecios): Desglose {
  const tienda = t.precio;
  const lleno = t.precioAntes ?? t.precio;
  const aj = c.preciosProducto[p.id] || {};
  const pol = aj.promo || c.politicaPromo;

  // 1) Política de descuento
  let base = tienda;
  if (lleno > tienda || pol.modo === "propio") {
    if (pol.modo === "quitar") base = lleno;
    else if (pol.modo === "reducir") base = lleno - (lleno - tienda) * Math.min(Math.max(pol.valor, 0), 100) / 100;
    else if (pol.modo === "propio") base = lleno * (1 - Math.min(Math.max(pol.valor, 0), 90) / 100);
  }

  // 2) Aumento / ajuste (el mismo ajuste se aplica al precio tachado para que el descuento sea coherente)
  const conPromo = pol.modo !== "quitar" && base < lleno;
  if (aj.precioFijo && aj.precioFijo > 0) {
    // Protección: si la tienda sube por encima de tu precio fijo, se vende al precio de la tienda (nunca a pérdida)
    const supera = tienda > aj.precioFijo;
    const venta = supera ? tienda : round(aj.precioFijo, c.redondeo);
    return { tienda, tiendaLleno: lleno, venta, antes: conPromo && lleno > venta ? round(lleno, c.redondeo) : null,
      ajuste: venta - tienda, origen: supera ? "⚠️ La tienda subió por encima de tu precio fijo: se vende al precio de la tienda" : "Precio fijo del producto" };
  }
  let adj = (x: number) => x, origen = "Precio de la tienda";
  if (aj.monto !== undefined && aj.monto !== null && aj.tipo) {
    const m = aj.monto, tp = aj.tipo;
    adj = (x) => (tp === "pct" ? x * (1 + m / 100) : x + m);
    origen = "Ajuste del producto";
  } else {
    const r = reglaPara(p, c.reglasPrecio);
    if (r) { adj = (x) => (r.tipo === "pct" ? x * (1 + r.monto / 100) : x + r.monto); origen = `Regla: ${describirRegla(r)}`; }
  }
  const venta = Math.max(round(adj(base), c.redondeo), 0);
  const antesCalc = round(adj(lleno), c.redondeo);
  const antes = conPromo && antesCalc > venta ? antesCalc : null;
  return { tienda, tiendaLleno: lleno, venta, antes, ajuste: venta - tienda, origen };
}

export function describirRegla(r: ReglaPrecio) {
  const m = (n?: number) => "$" + Math.round(n || 0).toLocaleString("es-CO");
  const que = r.criterio === "todos" ? "Todos" : r.criterio === "precio" ? `Precio ${m(r.valor)}` : r.criterio === "rango" ? `${m(r.valor)} – ${m(r.hasta)}` : `Marca ${r.marca}`;
  const cuanto = r.tipo === "pct" ? `${r.monto > 0 ? "+" : ""}${r.monto}%` : `${r.monto > 0 ? "+" : "−"}${m(Math.abs(r.monto))}`;
  return `${que}${r.fuente ? ` (Tienda ${r.fuente === "t2" ? 2 : 1})` : ""} → ${cuanto}`;
}

/** Aplica tus precios a un producto (todas sus tallas) */
export function aplicarPrecios<T extends Producto>(p: T, c: ConfigPrecios): T & { desglose: Desglose } {
  const tallas = p.tallas.map((t) => {
    const d = precioTalla(t, p, c);
    return { ...t, precio: d.venta, precioAntes: d.antes };
  });
  const dProd = precioTalla({ precio: p.precio, precioAntes: p.precioAntes }, p, c);
  const conStock = tallas.filter((t) => t.stock > 0);
  let precio = dProd.venta, precioAntes = dProd.antes;
  if (conStock.length) {
    const min = conStock.reduce((a, b) => (b.precio < a.precio ? b : a));
    precio = min.precio; precioAntes = min.precioAntes;
  }
  return { ...p, tallas, precio, precioAntes, desglose: dProd };
}
