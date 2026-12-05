"use client";
/** Qué está haciendo el visitante ahora mismo (eligiendo talla, llenando datos…) para "En vivo" del panel */
let actual: string | null = null;
export const leerActividad = () => actual;
export function ponerActividad(txt: string | null) {
  if (txt === actual) return;
  actual = txt;
  if (typeof window !== "undefined") window.dispatchEvent(new Event("actividad"));
}
/** Al cambiar de página o producto se borra sin avisar (la nueva vista pone la suya) */
export const limpiarActividad = () => { actual = null; };
