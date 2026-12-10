import "server-only";
import { getAjustes } from "./store";
import { scanState, startScan } from "./scanner";

// Re-escaneo automático: cada pocos minutos revisa si ya pasaron las horas elegidas desde el último escaneo
export const OPCIONES_AUTO = [0, 1, 3, 6, 12, 24];
const REVISAR_CADA = 5 * 60e3;
const REINTENTO_MIN = 30 * 60e3; // si falló, no reintentar antes de 30 min

const g = globalThis as unknown as { __autoScan?: { timer: NodeJS.Timeout | null; intentos: Record<string, number> } };
const st = (g.__autoScan ??= { timer: null, intentos: {} });
st.intentos ??= {};

export async function revisarAutoEscaneo() {
  try {
    const a = await getAjustes();
    const horas = a.autoEscaneo ?? 0;
    if (!horas || scanState().corriendo) return false;
    const ahora = Date.now();
    // las dos tiendas, una a la vez: la que más tiempo lleva sin actualizarse primero
    // (también las apagadas: así, cuando la prendas, ya está al día)
    const tiendas = ([["t1", a.urlTienda, a.ultimoEscaneo], ["t2", a.urlTienda2, a.ultimoEscaneo2]] as const)
      .filter(([, url]) => url)
      .map(([f, url, u]) => ({ f, url: url!, ultimo: u?.fecha ? new Date(u.fecha).getTime() : 0 }))
      .filter((t) => ahora - t.ultimo >= horas * 36e5 && ahora - (st.intentos[t.f] || 0) >= REINTENTO_MIN)
      .sort((x, y) => x.ultimo - y.ultimo);
    const t = tiendas[0];
    if (!t) return false;
    st.intentos[t.f] = ahora;
    console.log(`[auto-escaneo] Han pasado ${horas} h: actualizando tienda ${t.f === "t2" ? 2 : 1}…`);
    return startScan(t.url, t.f);
  } catch (e) { console.error("[auto-escaneo]", (e as Error).message); return false; }
}

export function iniciarAutoEscaneo() {
  if (st.timer) return;
  console.log("[auto-escaneo] activo: revisa cada 5 min si toca actualizar el catálogo");
  st.timer = setInterval(revisarAutoEscaneo, REVISAR_CADA);
  st.timer.unref?.();
  setTimeout(revisarAutoEscaneo, 60e3).unref?.(); // primera revisión al minuto de arrancar
}
