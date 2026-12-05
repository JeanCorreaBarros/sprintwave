// Cuánto stock se le muestra al cliente en cada talla
export type ModoStock = "siempre" | "pocas" | "nunca";
export const POCAS = 3; // "quedan pocas" desde esta cantidad hacia abajo
export const ILIMITADO = 99; // la tienda lo marca así cuando no lleva conteo

/** Texto corto para la fichita de la talla ("Quedan 2") o "" si no se muestra */
export function txtStockTalla(stock: number, modo: ModoStock = "siempre") {
  if (stock <= 0 || stock >= ILIMITADO || modo === "nunca") return "";
  if (modo === "pocas" && stock > POCAS) return "";
  return stock === 1 ? "¡Queda 1!" : `Quedan ${stock}`;
}
export const pocas = (stock: number) => stock > 0 && stock <= 2;
