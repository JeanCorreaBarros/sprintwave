"use client";
/** Achica y comprime una foto en el navegador antes de subirla (WebP, máx. 1600 px). Respeta transparencia. */
export async function comprimir(f: Blob, max = 1600, calidad = 0.86): Promise<Blob> {
  const bmp = await createImageBitmap(f);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const cv = document.createElement("canvas");
  cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
  cv.getContext("2d")!.drawImage(bmp, 0, 0, cv.width, cv.height);
  const webp = await new Promise<Blob | null>((r) => cv.toBlob(r, "image/webp", calidad));
  if (webp && webp.type === "image/webp") return webp;
  return new Promise((r) => cv.toBlob((b) => r(b || f), "image/png"));
}
