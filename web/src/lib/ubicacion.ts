"use client";
import { encontrarCiudad, textoCiudad } from "./colombia";

export type Ubicacion = { ciudad: string; direccion: string };

/** Pide la ubicación del celular (GPS) */
function posicion(): Promise<GeolocationPosition> {
  return new Promise((ok, mal) => {
    if (!("geolocation" in navigator)) return mal(new Error("Tu navegador no permite ubicarte"));
    navigator.geolocation.getCurrentPosition(ok, (e) => mal(new Error(
      e.code === e.PERMISSION_DENIED ? "No diste permiso de ubicación. Actívalo en tu navegador o escríbela a mano."
      : e.code === e.TIMEOUT ? "Tardó mucho en ubicarte. Intenta de nuevo o escríbela a mano."
      : "No pudimos ubicarte. Escríbela a mano.")), { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
  });
}

/** ¿El cliente ya dio permiso de ubicación antes? (así se detecta sin preguntar) */
export async function ubicacionPermitida() {
  try { return (await navigator.permissions.query({ name: "geolocation" })).state === "granted"; } catch { return false; }
}

/**
 * Ubica al cliente: ciudad ("Soledad, Atlántico") y dirección aproximada con barrio.
 * Las coordenadas solo se usan para traducirlas a una dirección (OpenStreetMap) y no se guardan.
 */
export async function ubicarme(): Promise<Ubicacion> {
  const { coords } = await posicion();
  const u = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&zoom=18&accept-language=es&lat=${coords.latitude.toFixed(6)}&lon=${coords.longitude.toFixed(6)}`;
  const r = await fetch(u, { headers: { Accept: "application/json" } }).catch(() => null);
  if (!r?.ok) throw new Error("No pudimos leer tu dirección. Escríbela a mano.");
  const a = ((await r.json()) as { address?: Record<string, string> }).address || {};
  // OpenStreetMap a veces dice "Perímetro Urbano Barranquilla" o "Bogotá ciudad": se limpia y se prueba cada nombre
  const limpiar = (v?: string) => (v || "").replace(/^(per[ií]metro urbano|zona urbana( de)?|cabecera municipal( de)?)\s+/i, "").replace(/\s+(ciudad|urbano)$/i, "").trim();
  const nombres = [a.city, a.town, a.village, a.municipality, a.county].map(limpiar).filter(Boolean);
  const dep = a.state || "";
  const c = nombres.map((n) => encontrarCiudad(n, dep)).find(Boolean) || null;
  const nombre = nombres[0] || "";
  const ciudad = c ? c.texto : nombre ? textoCiudad(nombre, dep.replace(/^Departamento (del? )?/i, "")) : "";
  const calle = [a.road, a.house_number && `#${a.house_number}`].filter(Boolean).join(" ");
  const barrio = (a.neighbourhood || a.suburb || a.quarter || a.residential || "").replace(/^(barrio|localidad|comuna)\s+/i, "");
  const direccion = [calle, barrio && `barrio ${barrio}`].filter(Boolean).join(", ");
  if (!ciudad && !direccion) throw new Error("No encontramos tu dirección. Escríbela a mano.");
  return { ciudad: ciudad.slice(0, 60), direccion: direccion.slice(0, 160) };
}
