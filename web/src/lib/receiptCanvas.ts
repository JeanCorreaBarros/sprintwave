import type { AjustesPublicos } from "./types";
import { cmTxt, money } from "./format";
import { celularVisible } from "./cliente";
import { loadImg } from "./promoCanvas";

export type ReciboData = {
  id: string; fecha: string; pares: number; total: number; ahorro: number;
  items: { nombre: string; marca: string; talla: string; qty: number; precio: number; precioAntes: number | null; imagen: string }[];
  cliente: { nombre: string; celular?: string; ciudad: string; direccion: string; nota: string };
};

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function ellipsis(ctx: CanvasRenderingContext2D, t: string, max: number) {
  if (ctx.measureText(t).width <= max) return t;
  while (t.length && ctx.measureText(t + "…").width > max) t = t.slice(0, -1);
  return t + "…";
}

/** Comprobante de pedido profesional (JPG) con fotos de los productos */
export async function drawRecibo(cv: HTMLCanvasElement, d: ReciboData, A: AjustesPublicos, CM: Record<string, number>, uni = (n: number) => `${n} par${n > 1 ? "es" : ""}`) {
  const W = 1080, M = 64, ROW = 190;
  const hasClient = Object.values(d.cliente).some((x) => x?.trim());
  const H = 430 + (hasClient ? 200 : 0) + d.items.length * ROW + 420;
  cv.width = W; cv.height = H;
  const ctx = cv.getContext("2d")!;
  const INK = A.colorPrincipal || "#111", BG = A.colorFondo || "#f3f0ea";
  const D = getComputedStyle(document.body).getPropertyValue("--font-archivo") || "Arial Black";
  const T = getComputedStyle(document.body).getPropertyValue("--font-inter") || "Arial";
  await document.fonts?.ready;

  ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);

  // Encabezado
  ctx.fillStyle = INK; ctx.fillRect(0, 0, W, 300);
  let lx = M;
  if (A.logo) {
    try {
      const lg = await loadImg(A.logo); const lh = 90, lw = Math.min(lg.width * (lh / lg.height), 300);
      ctx.fillStyle = "#fff"; rr(ctx, M - 10, 50, lw + 20, lh + 20, 18); ctx.fill();
      ctx.drawImage(lg, M, 60, lw, lh); lx = M + lw + 40;
    } catch {}
  }
  ctx.fillStyle = "#fff"; ctx.textAlign = "left";
  ctx.font = `800 46px ${D}`; ctx.letterSpacing = "10px";
  ctx.fillText((A.nombre || "").toUpperCase(), lx, 118); ctx.letterSpacing = "0px";
  ctx.font = `500 26px ${T}`; ctx.fillStyle = "rgba(255,255,255,.65)";
  ctx.fillText(`WhatsApp ${A.whatsappVisible || A.whatsapp}${A.instagram ? "  ·  @" + A.instagram.replace(/^@/, "") : ""}`, lx, 160);

  ctx.fillStyle = "rgba(255,255,255,.55)"; ctx.font = `700 24px ${T}`; ctx.letterSpacing = "5px";
  ctx.fillText("ORDEN DE PEDIDO", M, 236); ctx.letterSpacing = "0px";
  ctx.fillStyle = "#fff"; ctx.font = `900 52px ${D}`; ctx.fillText(`#${d.id}`, M, 280);
  const f = new Date(d.fecha);
  ctx.textAlign = "right"; ctx.font = `600 26px ${T}`; ctx.fillStyle = "rgba(255,255,255,.75)";
  ctx.fillText(f.toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric" }), W - M, 236);
  ctx.fillText(f.toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" }), W - M, 276);
  ctx.textAlign = "left";

  let y = 350;
  // Cliente
  if (hasClient) {
    ctx.fillStyle = "#fff"; rr(ctx, M, y, W - 2 * M, 160, 28); ctx.fill();
    ctx.fillStyle = "#77736b"; ctx.font = `700 22px ${T}`; ctx.letterSpacing = "4px"; ctx.fillText("CLIENTE", M + 32, y + 48); ctx.letterSpacing = "0px";
    ctx.fillStyle = INK; ctx.font = `800 34px ${T}`;
    ctx.fillText(ellipsis(ctx, (d.cliente.nombre || "—") + (d.cliente.celular ? `  ·  ${celularVisible(d.cliente.celular)}` : ""), W - 2 * M - 64), M + 32, y + 92);
    ctx.font = `500 26px ${T}`; ctx.fillStyle = "#555";
    const dir = [d.cliente.ciudad, d.cliente.direccion].filter(Boolean).join(" · ") + (d.cliente.nota ? `  —  ${d.cliente.nota}` : "");
    ctx.fillText(ellipsis(ctx, dir, W - 2 * M - 64), M + 32, y + 134);
    y += 200;
  }

  // Encabezado tabla
  ctx.fillStyle = "#77736b"; ctx.font = `700 22px ${T}`; ctx.letterSpacing = "4px";
  ctx.fillText("PRODUCTO", M, y + 10); ctx.textAlign = "right"; ctx.fillText("SUBTOTAL", W - M, y + 10); ctx.textAlign = "left"; ctx.letterSpacing = "0px";
  y += 34;

  // Productos
  for (let i = 0; i < d.items.length; i++) {
    const it = d.items[i];
    ctx.fillStyle = "#fff"; rr(ctx, M, y, W - 2 * M, ROW - 20, 28); ctx.fill();
    const s = ROW - 52;
    try {
      const img = await loadImg(it.imagen);
      ctx.save(); rr(ctx, M + 16, y + 16, s, s, 20); ctx.clip();
      const k = Math.max(s / img.width, s / img.height), sw = s / k, sh = s / k;
      ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, M + 16, y + 16, s, s); ctx.restore();
    } catch { ctx.fillStyle = "#eee"; rr(ctx, M + 16, y + 16, s, s, 20); ctx.fill(); }
    const tx = M + 16 + s + 28, maxW = W - M - 230 - tx;
    ctx.fillStyle = "#77736b"; ctx.font = `700 20px ${T}`; ctx.letterSpacing = "3px"; ctx.fillText(it.marca.toUpperCase(), tx, y + 52); ctx.letterSpacing = "0px";
    ctx.fillStyle = INK; ctx.font = `800 32px ${T}`; ctx.fillText(ellipsis(ctx, it.nombre.toUpperCase(), maxW), tx, y + 92);
    // chips talla / cantidad
    const chip = (label: string, cx: number, dark: boolean) => {
      ctx.font = `700 24px ${T}`; const w = ctx.measureText(label).width + 28;
      ctx.fillStyle = dark ? INK : "#ebe6dc"; rr(ctx, cx, y + 112, w, 42, 12); ctx.fill();
      ctx.fillStyle = dark ? "#fff" : INK; ctx.fillText(label, cx + 14, y + 141); return cx + w + 10;
    };
    let cx = chip(`Talla ${it.talla}`, tx, true);
    if (CM[it.talla]) cx = chip(cmTxt(CM[it.talla]), cx, false);
    chip(`x${it.qty}`, cx, false);
    ctx.textAlign = "right";
    ctx.fillStyle = INK; ctx.font = `800 34px ${T}`; ctx.fillText(money(it.precio * it.qty), W - M - 28, y + 82);
    ctx.font = `500 22px ${T}`; ctx.fillStyle = "#77736b";
    ctx.fillText(it.qty > 1 ? `${money(it.precio)} c/u` : it.precioAntes ? "" : "", W - M - 28, y + 118);
    if (it.precioAntes) {
      const t = money(it.precioAntes * it.qty); const w = ctx.measureText(t).width;
      ctx.fillText(t, W - M - 28, y + 148); ctx.fillRect(W - M - 28 - w, y + 140, w, 2);
    }
    ctx.textAlign = "left";
    y += ROW;
  }

  // Totales
  y += 10;
  ctx.fillStyle = INK; rr(ctx, M, y, W - 2 * M, d.ahorro > 0 ? 250 : 200, 32); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,.7)"; ctx.font = `600 28px ${T}`;
  ctx.fillText(uni(d.pares), M + 36, y + 62);
  if (d.ahorro > 0) {
    ctx.fillStyle = "#ffd84d"; ctx.textAlign = "right"; ctx.fillText(`Ahorras ${money(d.ahorro)}`, W - M - 36, y + 62); ctx.textAlign = "left";
  }
  ctx.fillStyle = "#fff"; ctx.font = `700 30px ${T}`; ctx.fillText("TOTAL", M + 36, y + (d.ahorro > 0 ? 190 : 150));
  ctx.textAlign = "right"; ctx.font = `900 72px ${D}`; ctx.fillText(money(d.total), W - M - 36, y + (d.ahorro > 0 ? 200 : 160)); ctx.textAlign = "left";
  y += (d.ahorro > 0 ? 250 : 200) + 50;

  ctx.textAlign = "center"; ctx.fillStyle = "#77736b"; ctx.font = `500 24px ${T}`;
  ctx.fillText("Precios sujetos a confirmación de disponibilidad. ¡Gracias por tu compra!", W / 2, y);
  ctx.font = `700 24px ${T}`; ctx.fillStyle = INK; ctx.fillText(`Pedido #${d.id}`, W / 2, y + 40);
  ctx.textAlign = "left";
  // Recorta el espacio sobrante al final
  const fin = Math.min(y + 90, H);
  const img = ctx.getImageData(0, 0, W, fin);
  cv.height = fin; ctx.putImageData(img, 0, 0);
}
