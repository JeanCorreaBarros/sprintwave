import "server-only";
import { getAjustes } from "./store";
import { scanState, startScan } from "./scanner";

// Re-escaneo automático: cada pocos minutos revisa si ya pasaron las horas elegidas desde el último escaneo
export const OPCIONES_AUTO = [0, 1, 3, 6, 12, 24];
const REVISAR_CADA = 5 * 60e3;
const REINTENTO_MIN = 30 * 60e3; // si falló, no reintentar antes de 30 min

const g = globalThis as unknown as { __autoScan?: { timer: NodeJS.Timeout | null; intento: number } };
const st = (g.__autoScan ??= { timer: null, intento: 0 });

export async function revisarAutoEscaneo() {
  try {
    const a = await getAjustes();
    const horas = a.autoEscaneo ?? 0;
    if (!horas || !a.urlTienda || scanState().corriendo) return false;
    const ultimo = a.ultimoEscaneo?.fecha ? new Date(a.ultimoEscaneo.fecha).getTime() : 0;
    const ahora = Date.now();
    if (ahora - ultimo < horas * 36e5 || ahora - st.intento < REINTENTO_MIN) return false;
    st.intento = ahora;
    console.log(`[auto-escaneo] Han pasado ${horas} h: actualizando catálogo…`);
    return startScan(a.urlTienda);
  } catch (e) { console.error("[auto-escaneo]", (e as Error).message); return false; }
}

export function iniciarAutoEscaneo() {
  if (st.timer) return;
  console.log("[auto-escaneo] activo: revisa cada 5 min si toca actualizar el catálogo");
  st.timer = setInterval(revisarAutoEscaneo, REVISAR_CADA);
  st.timer.unref?.();
  setTimeout(revisarAutoEscaneo, 60e3).unref?.(); // primera revisión al minuto de arrancar
}
