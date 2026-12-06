"use client";
/** Rectángulo en fracciones de la imagen (0 a 1) */
export type Caja = { x: number; y: number; w: number; h: number };

/** píxel del fondo oscuro de WhatsApp (texto de abajo, bordes del chat): gris casi negro y parejo */
const oscuro = (r: number, g: number, b: number) => Math.max(r, g, b) - Math.min(r, g, b) < 24 && (r + g + b) / 3 < 72;

/** el tramo seguido más largo donde `ok` se cumple */
function tramoMasLargo(n: number, ok: (i: number) => boolean): [number, number] {
  let mejor: [number, number] = [0, -1], ini = -1;
  for (let i = 0; i <= n; i++) {
    if (i < n && ok(i)) { if (ini < 0) ini = i; continue; }
    if (ini >= 0 && i - 1 - ini > mejor[1] - mejor[0]) mejor = [ini, i - 1];
    ini = -1;
  }
  return mejor;
}

/**
 * Dónde está la foto del producto dentro de la captura: la zona más grande que NO es el fondo oscuro del chat.
 * Si eso no sale claro (por ejemplo una foto muy oscura), usa el rectángulo que dijo la IA.
 */
export function cajaDeFoto(img: ImageData, ia: Caja | null): Caja {
  const { width: w, height: h, data } = img;
  const esOsc = (x: number, y: number) => { const i = (y * w + x) * 4; return oscuro(data[i], data[i + 1], data[i + 2]); };
  const filaOsc = Array.from({ length: h }, (_, y) => { let c = 0; for (let x = 0; x < w; x++) c += +esOsc(x, y); return c / w; });
  // filas de foto; los tramos oscuros cortos (un tenis negro, una sombra) se cuentan como foto:
  // el texto del chat y los bordes son bloques oscuros mucho más altos
  const foto = filaOsc.map((f) => f < 0.5);
  const hueco = Math.round(h * 0.09);
  for (let y = 0; y < h;) {
    if (foto[y]) { y++; continue; }
    let z = y; while (z < h && !foto[z]) z++;
    if (y > 0 && z < h && z - y <= hueco) for (let k = y; k < z; k++) foto[k] = true;
    y = z;
  }
  const [y0, y1] = tramoMasLargo(h, (y) => foto[y]);
  const alto = y1 - y0 + 1;
  const colOsc = Array.from({ length: w }, (_, x) => { let c = 0; for (let y = y0; y <= y1; y++) c += +esOsc(x, y); return alto > 0 ? c / alto : 1; });
  const [x0, x1] = tramoMasLargo(w, (x) => colOsc[x] < 0.5);
  const heur: Caja = { x: x0 / w, y: y0 / h, w: (x1 - x0 + 1) / w, h: alto / h };
  const okHeur = heur.w > 0.4 && heur.h > 0.3;
  if (!ia) return okHeur ? heur : { x: 0, y: 0, w: 1, h: 1 };
  if (!okHeur) return ia;
  // si la IA y la detección no se parecen nada, se confía en la IA
  const ix = Math.max(0, Math.min(heur.x + heur.w, ia.x + ia.w) - Math.max(heur.x, ia.x));
  const iy = Math.max(0, Math.min(heur.y + heur.h, ia.y + ia.h) - Math.max(heur.y, ia.y));
  const inter = ix * iy, union = heur.w * heur.h + ia.w * ia.h - inter;
  return union > 0 && inter / union >= 0.45 ? heur : ia;
}

/** Recorta la foto del producto de la captura y la devuelve lista para subir (WebP, máx. 1400 px) */
export async function recortarFoto(f: Blob, ia: Caja | null): Promise<{ blob: Blob; caja: Caja }> {
  const bmp = await createImageBitmap(f);
  const k = Math.min(1, 360 / bmp.width);
  const sw = Math.max(1, Math.round(bmp.width * k)), sh = Math.max(1, Math.round(bmp.height * k));
  const chico = document.createElement("canvas"); chico.width = sw; chico.height = sh;
  const cx = chico.getContext("2d", { willReadFrequently: true })!;
  cx.drawImage(bmp, 0, 0, sw, sh);
  const caja = cajaDeFoto(cx.getImageData(0, 0, sw, sh), ia);
  // un pelito hacia adentro para no llevarse esquinas redondeadas ni bordes
  const m = 0.006;
  const x = Math.round((caja.x + m) * bmp.width), y = Math.round((caja.y + m) * bmp.height);
  const w = Math.max(10, Math.round((caja.w - 2 * m) * bmp.width)), h = Math.max(10, Math.round((caja.h - 2 * m) * bmp.height));
  const esc = Math.min(1, 1400 / Math.max(w, h));
  const cv = document.createElement("canvas"); cv.width = Math.round(w * esc); cv.height = Math.round(h * esc);
  cv.getContext("2d")!.drawImage(bmp, x, y, w, h, 0, 0, cv.width, cv.height);
  const blob = await new Promise<Blob | null>((r) => cv.toBlob(r, "image/webp", 0.88));
  return { blob: blob && blob.type === "image/webp" ? blob : await new Promise<Blob>((r) => cv.toBlob((b) => r(b!), "image/jpeg", 0.9)), caja };
}
