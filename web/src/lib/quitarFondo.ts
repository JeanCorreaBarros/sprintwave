"use client";
// Quita el fondo de una foto EN EL NAVEGADOR (gratis, nada sale a otro servidor).
// Modelo ormbg (licencia Apache-2.0). La primera vez descarga ~180 MB y queda guardado en el navegador.
type Pipe = (img: unknown) => Promise<{ toCanvas: () => HTMLCanvasElement | OffscreenCanvas } | { toCanvas: () => HTMLCanvasElement | OffscreenCanvas }[]>;
let cargando: Promise<Pipe> | null = null;
// Si la GPU del equipo falla, se usa el procesador (más lento, pero funciona en todos)
let sinGPU = false;
// BiRefNet se queda sin memoria (bad_alloc) en el procesador; ormbg (Apache-2.0, base ISNet) es liviano y sí corre
const MODELO = "onnx-community/ormbg-ONNX";

export type Progreso = (pct: number, etapa: string) => void;

async function modelo(onProg?: Progreso): Promise<Pipe> {
  if (!cargando) {
    cargando = (async () => {
      const { pipeline, env } = await import("@huggingface/transformers");
      env.allowLocalModels = false;
      const archivos: Record<string, { loaded: number; total: number }> = {};
      // WebGPU falla en muchas tarjetas de video con este modelo: se usa el procesador (WASM), que funciona en todos
      const gpu = false && !sinGPU;
      const p = await pipeline("background-removal", MODELO, {
        dtype: "fp32",
        device: gpu ? "webgpu" : "wasm",
        progress_callback: (x: { status: string; file?: string; loaded?: number; total?: number }) => {
          if (x.status === "progress" && x.file) {
            archivos[x.file] = { loaded: x.loaded || 0, total: x.total || 0 };
            const t = Object.values(archivos).reduce((a, f) => a + f.total, 0), l = Object.values(archivos).reduce((a, f) => a + f.loaded, 0);
            onProg?.(t ? Math.round((l / t) * 100) : 0, "Descargando el recortador (solo la primera vez)…");
          }
        },
      });
      return p as unknown as Pipe;
    })().catch((e) => { cargando = null; throw e; });
  }
  return cargando;
}

/** Devuelve un PNG con fondo transparente */
export async function quitarFondo(src: Blob | string, onProg?: Progreso): Promise<Blob> {
  onProg?.(0, "Preparando…");
  const pipe = await modelo(onProg);
  onProg?.(100, "Recortando…");
  const url = typeof src === "string" ? src : URL.createObjectURL(src);
  try {
    let out;
    try { out = await pipe(url); }
    catch (e) {
      if (sinGPU) throw e;
      sinGPU = true; cargando = null;
      onProg?.(100, "Recortando con el procesador…");
      out = await (await modelo(onProg))(url);
    }
    const img = Array.isArray(out) ? out[0] : out;
    const cv = img.toCanvas();
    const blob = "convertToBlob" in cv ? await cv.convertToBlob({ type: "image/png" }) : await new Promise<Blob>((res, rej) => (cv as HTMLCanvasElement).toBlob((b) => (b ? res(b) : rej(new Error("No se pudo recortar"))), "image/png"));
    return recortarBordes(blob);
  } finally { if (typeof src !== "string") URL.revokeObjectURL(url); }
}

/** Quita el espacio transparente sobrante alrededor del producto */
async function recortarBordes(png: Blob): Promise<Blob> {
  const bmp = await createImageBitmap(png);
  const cv = document.createElement("canvas"); cv.width = bmp.width; cv.height = bmp.height;
  const ctx = cv.getContext("2d")!; ctx.drawImage(bmp, 0, 0);
  const { data, width: w, height: h } = ctx.getImageData(0, 0, cv.width, cv.height);
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3] > 12) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return png;
  const pad = Math.round(Math.max(x1 - x0, y1 - y0) * 0.03);
  x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(w - 1, x1 + pad); y1 = Math.min(h - 1, y1 + pad);
  const out = document.createElement("canvas"); out.width = x1 - x0 + 1; out.height = y1 - y0 + 1;
  out.getContext("2d")!.drawImage(cv, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
  return new Promise((res) => out.toBlob((b) => res(b || png), "image/png"));
}
