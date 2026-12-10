import type { AjustesPublicos, Producto } from "./types";
import { inStock, money, pct } from "./format";

export type Formato = "story" | "post" | "square";
export const FORMATOS: Record<Formato, [number, number]> = { story: [1080, 1920], post: [1080, 1350], square: [1080, 1080] };

const cache: Record<string, Promise<HTMLImageElement>> = {};
export function loadImg(src: string) {
  cache[src] ||= new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  return cache[src];
}
function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function cover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const s = Math.max(w / img.width, h / img.height), sw = w / s, sh = h / s;
  ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
}
function fit(ctx: CanvasRenderingContext2D, text: string, maxW: number, size: number, weight: number, fam: string) {
  let s = size;
  do { ctx.font = `${weight} ${s}px ${fam}`; s -= 2; } while (ctx.measureText(text).width > maxW && s > 20);
  return s + 2;
}

/**
 * Dibuja la imagen promocional.
 * - Sin `fondoIA`: tarjeta con la foto real del producto.
 * - Con `fondoIA`: la imagen generada por IA a sangre completa, con textos encima.
 */
export async function drawPromo(cv: HTMLCanvasElement, p: Producto, A: AjustesPublicos,
  o: { formato: Formato; tema: "light" | "dark"; fondoIA?: string; titular?: string }) {
  const [W, H] = FORMATOS[o.formato];
  cv.width = W; cv.height = H;
  const ctx = cv.getContext("2d")!;
  const dark = o.tema === "dark" || !!o.fondoIA;
  const BG = o.tema === "dark" ? "#111" : A.colorFondo || "#f3f0ea";
  const FG = dark ? "#fff" : A.colorPrincipal || "#111";
  const MUT = dark ? "rgba(255,255,255,.72)" : "#77736b";
  const ACC = "#e5484d";
  const D = getComputedStyle(document.body).getPropertyValue("--font-archivo") || "Arial Black";
  const T = getComputedStyle(document.body).getPropertyValue("--font-inter") || "Arial";
  await document.fonts?.ready;
  const M = 64;
  const off = pct(p);

  ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);

  if (o.fondoIA) {
    try { cover(ctx, await loadImg(o.fondoIA), 0, 0, W, H); } catch {}
    const g1 = ctx.createLinearGradient(0, 0, 0, H * 0.22);
    g1.addColorStop(0, "rgba(0,0,0,.55)"); g1.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g1; ctx.fillRect(0, 0, W, H * 0.22);
    const g2 = ctx.createLinearGradient(0, H * 0.5, 0, H);
    g2.addColorStop(0, "rgba(0,0,0,0)"); g2.addColorStop(0.45, "rgba(0,0,0,.6)"); g2.addColorStop(1, "rgba(0,0,0,.88)");
    ctx.fillStyle = g2; ctx.fillRect(0, H * 0.5, W, H * 0.5);
  }

  // Marca
  let y = o.formato === "story" ? 120 : 64;
  if (A.logo) {
    try {
      const lg = await loadImg(A.logo); const lh = 84, lw = Math.min(lg.width * (lh / lg.height), W * 0.5);
      ctx.drawImage(lg, (W - lw) / 2, y - 12, lw, lh);
    } catch {}
  } else {
    ctx.fillStyle = FG; ctx.textAlign = "center"; ctx.font = `800 42px ${D}`;
    ctx.letterSpacing = "14px"; ctx.fillText((A.nombre || "").toUpperCase(), W / 2 + 7, y + 48); ctx.letterSpacing = "0px";
  }
  y += 112;

  // Foto (solo modo tarjeta)
  const footer = o.formato === "square" ? 340 : o.formato === "post" ? 440 : 660;
  if (!o.fondoIA) {
    const ph = H - y - footer;
    try {
      const img = await loadImg(p.imagenes[0]);
      ctx.save(); rr(ctx, M, y, W - 2 * M, ph, 40); ctx.clip(); cover(ctx, img, M, y, W - 2 * M, ph); ctx.restore();
    } catch { ctx.fillStyle = "#ccc"; rr(ctx, M, y, W - 2 * M, ph, 40); ctx.fill(); }
    if (off) badge(y + 32);
    y += ph + (o.formato === "square" ? 52 : 74);
  } else {
    if (off) badge(y + 10);
    y = H - footer + (o.formato === "square" ? 52 : 74);
  }
  function badge(by: number) {
    ctx.fillStyle = ACC; rr(ctx, M + 32, by, 250, 88, 20); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = `900 48px ${D}`; ctx.textAlign = "center"; ctx.fillText(`-${off}% OFF`, M + 157, by + 62);
  }

  // Textos
  ctx.textAlign = "left";
  if (o.titular) {
    ctx.fillStyle = dark ? "#ffd84d" : ACC; ctx.font = `800 30px ${T}`; ctx.letterSpacing = "3px";
    ctx.fillText(o.titular.toUpperCase().slice(0, 40), M, y - 52); ctx.letterSpacing = "0px";
  }
  ctx.fillStyle = MUT; ctx.font = `700 30px ${T}`; ctx.letterSpacing = "6px";
  ctx.fillText(p.marca.toUpperCase(), M, y); ctx.letterSpacing = "0px";
  y += o.formato === "square" ? 64 : 80;
  const name = p.nombre.toUpperCase();
  ctx.fillStyle = FG; ctx.font = `900 ${fit(ctx, name, W - 2 * M, o.formato === "square" ? 62 : 80, 900, D)}px ${D}`;
  ctx.fillText(name, M, y);
  y += o.formato === "square" ? 78 : 98;
  ctx.font = `800 ${o.formato === "square" ? 56 : 66}px ${T}`; ctx.fillStyle = p.precioAntes ? (dark ? "#ff6b6b" : ACC) : FG;
  const pr = money(p.precio); ctx.fillText(pr, M, y);
  if (p.precioAntes) {
    const pw = ctx.measureText(pr).width;
    ctx.font = `500 38px ${T}`; ctx.fillStyle = MUT;
    const bt = money(p.precioAntes), bx = M + pw + 26; ctx.fillText(bt, bx, y);
    ctx.fillRect(bx, y - 13, ctx.measureText(bt).width, 3);
  }

  // Tallas disponibles
  const sizes = inStock(p);
  if (o.formato !== "square" && sizes.length) {
    y += 46;
    ctx.fillStyle = MUT; ctx.font = `700 24px ${T}`; ctx.letterSpacing = "4px";
    ctx.fillText("TALLAS DISPONIBLES", M, y + 6); ctx.letterSpacing = "0px";
    y += 26;
    const cols = Math.min(Math.max(sizes.length, 6), 8), gap = 14, bw = (W - 2 * M - gap * (cols - 1)) / cols, bh = 74;
    sizes.slice(0, 16).forEach((s, i) => {
      const cx = M + (i % cols) * (bw + gap), cy = y + Math.floor(i / cols) * (bh + gap);
      ctx.fillStyle = dark ? "rgba(255,255,255,.95)" : FG; rr(ctx, cx, cy, bw, bh, 18); ctx.fill();
      ctx.fillStyle = dark ? "#111" : BG; ctx.font = `800 34px ${T}`; ctx.textAlign = "center";
      ctx.fillText(s.talla, cx + bw / 2, cy + 49);
    });
    ctx.textAlign = "left";
  }

  // WhatsApp
  const fy = H - (o.formato === "story" ? 170 : 110);
  ctx.fillStyle = "#1fa855"; rr(ctx, M, fy, W - 2 * M, 98, 49); ctx.fill();
  ctx.fillStyle = "#fff"; ctx.font = `800 40px ${T}`; ctx.textAlign = "center";
  const cta = A.dominio ? `Compra en ${A.dominio}` : `Pide por WhatsApp  ${A.whatsappVisible || A.whatsapp}`;
  let cs = 40; do { ctx.font = `800 ${cs}px ${T}`; cs -= 2; } while (ctx.measureText(cta).width > W - 2 * M - 60 && cs > 22);
  ctx.fillText(cta, W / 2, fy + 63);
  if (A.instagram && o.formato === "story") {
    ctx.fillStyle = MUT; ctx.font = `600 30px ${T}`; ctx.fillText("@" + A.instagram.replace(/^@/, ""), W / 2, fy - 30);
  }
  ctx.textAlign = "left";
}

export const canvasBlob = (cv: HTMLCanvasElement) => new Promise<Blob | null>((r) => cv.toBlob(r, "image/jpeg", 0.92));
export async function downloadCanvas(cv: HTMLCanvasElement, name: string) {
  const b = await canvasBlob(cv); if (!b) return;
  const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
export async function shareCanvas(cv: HTMLCanvasElement, name: string, text: string) {
  const b = await canvasBlob(cv); if (!b) return false;
  const file = new File([b], name, { type: "image/jpeg" });
  if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], text }); return true; }
  await downloadCanvas(cv, name); return false;
}
