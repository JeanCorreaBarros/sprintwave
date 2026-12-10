"use client";
import type { AjustesPublicos, Producto } from "./types";
import { inStock, money, pct } from "./format";
import { FORMATOS, loadImg, type Formato } from "./promoCanvas";

// Diseños publicitarios con el producto RECORTADO (sin fondo), al estilo de los afiches de marca.
export type Diseno = "rasgado" | "gigante" | "diagonal" | "editorial" | "neon";
export const DISENOS: Record<Diseno, string> = {
  rasgado: "Papel rasgado", gigante: "Letra gigante", diagonal: "Diagonal", editorial: "Editorial", neon: "Noche neón",
};
export type Paleta = { nombre: string; a: string; b: string; acc: string };
export const PALETAS: Record<string, Paleta> = {
  verde: { nombre: "Verde", a: "#2f6b4f", b: "#f2efe8", acc: "#2f6b4f" },
  negro: { nombre: "Negro", a: "#151515", b: "#f2f0eb", acc: "#e5484d" },
  rojo: { nombre: "Rojo", a: "#c8102e", b: "#fbf5ee", acc: "#151515" },
  azul: { nombre: "Azul", a: "#1d3a8a", b: "#eef2f7", acc: "#f5b700" },
  naranja: { nombre: "Naranja", a: "#e8590c", b: "#fff4e6", acc: "#151515" },
  lila: { nombre: "Lila", a: "#6046c9", b: "#f3f0ff", acc: "#ffd84d" },
  arena: { nombre: "Arena", a: "#9a7b4f", b: "#f7f1e6", acc: "#2b2118" },
};

export type OpcionesDiseno = {
  formato: Formato; diseno: Diseno; paleta: Paleta;
  recorte?: string | null;   // PNG sin fondo (si no hay, se usa la foto original en una tarjeta)
  titular?: string; semilla?: number;
  /** sin precio (ni % de descuento): para que el cliente comparta el producto */
  sinPrecio?: boolean;
};

const fuentes = () => ({
  D: getComputedStyle(document.body).getPropertyValue("--font-archivo") || "Arial Black",
  T: getComputedStyle(document.body).getPropertyValue("--font-inter") || "Arial",
});
function azar(seed: number) { let s = seed || 1; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; }
function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
/** Ajusta el tamaño de letra para que el texto quepa en maxW */
function ajustar(ctx: CanvasRenderingContext2D, t: string, maxW: number, size: number, peso: string, fam: string) {
  let s = size;
  do { ctx.font = `${peso} ${s}px ${fam}`; s -= 4; } while (ctx.measureText(t).width > maxW && s > 24);
  return s + 4;
}
/** Palabra grande: la marca, o la primera palabra del nombre */
const palabra = (p: Producto) => (p.marca || p.nombre.split(" ")[0] || "").toUpperCase().slice(0, 14);

/** Dibuja el producto: recortado (con sombra en el piso) o la foto en tarjeta */
async function producto(ctx: CanvasRenderingContext2D, p: Producto, recorte: string | null | undefined,
  cx: number, cy: number, maxW: number, maxH: number, rot: number, sombra: "piso" | "brillo" | "larga" = "piso", color = "#000") {
  let img: HTMLImageElement;
  try { img = await loadImg(recorte || p.imagenes[0]); } catch { return; }
  const k = Math.min(maxW / img.width, maxH / img.height);
  const w = img.width * k, h = img.height * k;
  if (recorte) {
    if (sombra === "piso") {
      const g = ctx.createRadialGradient(cx, cy + h * 0.42, 1, cx, cy + h * 0.42, w * 0.5);
      g.addColorStop(0, "rgba(0,0,0,.38)"); g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.save(); ctx.translate(cx, cy + h * 0.42); ctx.scale(1, 0.16); ctx.translate(-cx, -(cy + h * 0.42));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy + h * 0.42, w * 0.5, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
    if (sombra === "brillo") { ctx.shadowColor = color; ctx.shadowBlur = 80; }
    else if (sombra === "larga") { ctx.shadowColor = "rgba(0,0,0,.35)"; ctx.shadowBlur = 40; ctx.shadowOffsetX = 30; ctx.shadowOffsetY = 50; }
    else { ctx.shadowColor = "rgba(0,0,0,.25)"; ctx.shadowBlur = 30; ctx.shadowOffsetY = 18; }
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
    ctx.restore();
  } else {
    // Sin recorte: la foto en una tarjeta inclinada
    const s = Math.min(maxW, maxH) * 0.92;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot * 0.6);
    ctx.shadowColor = "rgba(0,0,0,.3)"; ctx.shadowBlur = 40; ctx.shadowOffsetY = 20;
    ctx.fillStyle = "#fff"; rr(ctx, -s / 2 - 14, -s / 2 - 14, s + 28, s + 28, 36); ctx.fill(); ctx.shadowColor = "transparent";
    rr(ctx, -s / 2, -s / 2, s, s, 26); ctx.clip();
    const c = Math.max(s / img.width, s / img.height);
    ctx.drawImage(img, -img.width * c / 2, -img.height * c / 2, img.width * c, img.height * c);
    ctx.restore();
  }
}

/** Flecha "dibujada a mano" */
function flecha(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, curva: number, color: string, grosor = 6) {
  const mx = (x1 + x2) / 2 + curva, my = (y1 + y2) / 2 - Math.abs(curva) * 0.4;
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = grosor; ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(mx, my, x2, y2); ctx.stroke();
  const ang = Math.atan2(y2 - my, x2 - mx), L = 34;
  ctx.beginPath(); ctx.moveTo(x2 - L * Math.cos(ang - 0.5), y2 - L * Math.sin(ang - 0.5)); ctx.lineTo(x2, y2);
  ctx.lineTo(x2 - L * Math.cos(ang + 0.5), y2 - L * Math.sin(ang + 0.5)); ctx.stroke();
  ctx.restore();
}
/** Cinta tipo etiqueta ("ON SALE!") */
function cinta(ctx: CanvasRenderingContext2D, t: string, cx: number, cy: number, fondo: string, texto: string, D: string, rot = -0.06) {
  const W = ctx.canvas.width, maxTexto = W - 260;
  let fs = 46;
  do { ctx.font = `900 ${fs}px ${D}`; fs -= 2; } while (ctx.measureText(t).width > maxTexto && fs > 24);
  const w = ctx.measureText(t).width + 80, h = 84;
  cx = Math.min(Math.max(cx, w / 2 + 70), W - w / 2 - 70); // que las puntas no se salgan
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
  ctx.fillStyle = shade(fondo, -30);
  ctx.beginPath(); ctx.moveTo(-w / 2 - 50, -h / 2 + 18); ctx.lineTo(-w / 2 + 10, -h / 2 + 18); ctx.lineTo(-w / 2 + 10, h / 2 + 18); ctx.lineTo(-w / 2 - 50, h / 2 + 18); ctx.lineTo(-w / 2 - 28, 18); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(w / 2 + 50, -h / 2 + 18); ctx.lineTo(w / 2 - 10, -h / 2 + 18); ctx.lineTo(w / 2 - 10, h / 2 + 18); ctx.lineTo(w / 2 + 50, h / 2 + 18); ctx.lineTo(w / 2 + 28, 18); ctx.closePath(); ctx.fill();
  ctx.shadowColor = "rgba(0,0,0,.25)"; ctx.shadowBlur = 16; ctx.shadowOffsetY = 6;
  ctx.fillStyle = fondo; rr(ctx, -w / 2, -h / 2, w, h, 8); ctx.fill(); ctx.shadowColor = "transparent";
  ctx.fillStyle = texto; ctx.textAlign = "center"; ctx.fillText(t, 0, 16);
  ctx.restore();
}
/** Texto centrado dentro de un círculo de radio r: lo parte en 1–3 líneas y elige la letra más grande que quepa */
function textoEnCirculo(ctx: CanvasRenderingContext2D, t: string, r: number, D: string, max: number) {
  const palabras = t.split(/\s+/).filter(Boolean);
  let mejor = { size: 0, lineas: [t] };
  for (let n = 1; n <= Math.min(3, palabras.length); n++) {
    // reparte las palabras en n líneas lo más parejas posible
    const por = Math.ceil(palabras.join(" ").length / n), lineas: string[] = [];
    let cur = "";
    for (const w of palabras) { if (cur && (cur + " " + w).length > por && lineas.length < n - 1) { lineas.push(cur); cur = w; } else cur = cur ? cur + " " + w : w; }
    lineas.push(cur);
    for (let s = max; s >= 18; s -= 2) {
      ctx.font = `900 ${s}px ${D}`;
      const alto = lineas.length * s * 1.02;
      const ancho = Math.max(...lineas.map((l) => ctx.measureText(l).width));
      // cabe si la caja de texto entra en el círculo (con margen)
      if (Math.hypot(ancho / 2, alto / 2) <= r * 0.84) { if (s > mejor.size) mejor = { size: s, lineas }; break; }
    }
  }
  ctx.font = `900 ${mejor.size}px ${D}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  const h = mejor.size * 1.02;
  mejor.lineas.forEach((l, i) => ctx.fillText(l, 0, (i - (mejor.lineas.length - 1) / 2) * h + mejor.size * 0.06));
  ctx.textBaseline = "alphabetic";
}
/** Palabra corta del titular para textos verticales o pequeños */
const corto = (t?: string) => ({ "Nuevo ingreso": "NUEVO", "Últimas unidades": "ÚLTIMAS", "Promo de la semana": "PROMO", "Más vendido": "TOP", "Edición limitada": "LIMITED" } as Record<string, string>)[t || ""] || (t || "NEW").split(" ")[0].toUpperCase().slice(0, 9);

function shade(hex: string, n: number) {
  const v = parseInt(hex.slice(1), 16);
  const c = (x: number) => Math.max(0, Math.min(255, x + n));
  return `rgb(${c(v >> 16)},${c((v >> 8) & 255)},${c(v & 255)})`;
}
function claro(hex: string) { const v = parseInt(hex.slice(1), 16); return ((v >> 16) * 299 + ((v >> 8) & 255) * 587 + (v & 255) * 114) / 1000 > 150; }

/** Tallas en fichitas blancas (se leen sobre cualquier fondo). Reparte en 1 o 2 filas y achica la letra si hace falta. */
function chipsTallas(ctx: CanvasRenderingContext2D, tallas: string[], W: number, M: number, fondo: number, maxFilas: number) {
  const { T } = fuentes();
  const maxW = W - 2 * M, gap = 10;
  const items = ["TALLAS", ...tallas];
  let size = 32, filas: { t: string; w: number }[][] = [];
  const medir = (sz: number) => {
    const pad = Math.round(sz * 0.55);
    const out: { t: string; w: number }[][] = [[]];
    let ancho = 0;
    for (const t of items) {
      ctx.font = `${t === "TALLAS" ? 800 : 800} ${t === "TALLAS" ? Math.round(sz * 0.62) : sz}px ${T}`;
      if (t === "TALLAS") ctx.letterSpacing = "3px";
      const w = Math.max(ctx.measureText(t).width + pad * 2, sz * 1.9);
      ctx.letterSpacing = "0px";
      if (ancho && ancho + gap + w > maxW) { out.push([]); ancho = 0; }
      out[out.length - 1].push({ t, w }); ancho += (ancho ? gap : 0) + w;
    }
    return out;
  };
  do { filas = medir(size); size -= 2; } while (filas.length > maxFilas && size >= 20);
  size += 2;
  // Filas parejas (ej. 6 y 6, no 10 y 2)
  if (filas.length > 1) {
    const todos = filas.flat(), por = Math.ceil(todos.length / filas.length);
    const parejas = Array.from({ length: filas.length }, (_, i) => todos.slice(i * por, (i + 1) * por)).filter((x) => x.length);
    if (parejas.every((fl) => fl.reduce((s, x) => s + x.w, 0) + gap * (fl.length - 1) <= maxW)) filas = parejas;
  }
  const h = Math.round(size * 1.75);
  const alto = filas.length * h + (filas.length - 1) * gap;
  let y = fondo - alto;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  for (const fila of filas) {
    const total = fila.reduce((s, x) => s + x.w, 0) + gap * (fila.length - 1);
    let x = (W - total) / 2;
    for (const { t, w } of fila) {
      const etiqueta = t === "TALLAS";
      ctx.save(); ctx.shadowColor = "rgba(0,0,0,.18)"; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3;
      ctx.fillStyle = etiqueta ? "#151515" : "#fff"; rr(ctx, x, y, w, h, h / 2); ctx.fill(); ctx.restore();
      if (!etiqueta) { ctx.strokeStyle = "rgba(0,0,0,.12)"; ctx.lineWidth = 2; rr(ctx, x, y, w, h, h / 2); ctx.stroke(); }
      ctx.fillStyle = etiqueta ? "#fff" : "#151515";
      ctx.font = `800 ${etiqueta ? Math.round(size * 0.62) : size}px ${T}`;
      if (etiqueta) ctx.letterSpacing = "3px";
      ctx.fillText(t, x + w / 2 + (etiqueta ? 1.5 : 0), y + h / 2 + 1);
      ctx.letterSpacing = "0px";
      x += w + gap;
    }
    y += h + gap;
  }
  ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
  return fondo - alto; // arriba de las tallas
}

/** Precio + tallas + WhatsApp abajo (común a todos los diseños). Devuelve dónde empieza el pie (para poner texto encima). */
function pie(ctx: CanvasRenderingContext2D, p: Producto, A: AjustesPublicos, W: number, H: number, f: Formato, c: { fg: string; mut: string; pill: string; pillTxt: string; precio: string }, sinPrecio = false) {
  const { D, T } = fuentes();
  const M = 70, alto = f === "story" ? 150 : 100;
  const fy = H - alto - (f === "story" ? 40 : 10);
  // Botón de abajo: el dominio de la tienda (o el WhatsApp). Con dominio no va en verde de WhatsApp.
  const verde = A.dominio && c.pill === "#1fa855";
  ctx.fillStyle = verde ? (c.precio === "#fff" ? "#fff" : "#151515") : c.pill; rr(ctx, M, fy, W - 2 * M, 92, 46); ctx.fill();
  ctx.fillStyle = verde ? (c.precio === "#fff" ? "#151515" : "#fff") : c.pillTxt; ctx.font = `800 38px ${T}`; ctx.textAlign = "center";
  const cta = A.dominio ? `Compra en ${A.dominio}` : `Pide por WhatsApp · ${A.whatsappVisible || A.whatsapp}`;
  let cs = 38; do { ctx.font = `800 ${cs}px ${T}`; cs -= 2; } while (ctx.measureText(cta).width > W - 2 * M - 60 && cs > 22);
  ctx.fillText(cta, W / 2, fy + 60);
  // Tallas: en su propia franja, entre el precio y el botón de WhatsApp
  const tallas = inStock(p).map((t) => t.talla);
  const arriba = tallas.length && f !== "square" ? chipsTallas(ctx, tallas, W, M, fy - 22, f === "story" ? 2 : 1) : fy;
  if (sinPrecio) { ctx.textAlign = "left"; return arriba - 30; }
  // Precio
  const py = arriba - (f === "square" ? 34 : 26);
  ctx.textAlign = "left"; ctx.fillStyle = c.precio; ctx.font = `900 ${f === "square" ? 70 : 84}px ${D}`;
  const pr = money(p.precio); ctx.fillText(pr, M, py);
  const pw = ctx.measureText(pr).width;
  if (p.precioAntes) {
    ctx.font = `600 38px ${T}`; ctx.fillStyle = c.mut;
    const t = money(p.precioAntes); ctx.fillText(t, M + pw + 24, py - 6);
    ctx.fillRect(M + pw + 24, py - 19, ctx.measureText(t).width, 3);
  }
  ctx.textAlign = "left";
  return py - (f === "square" ? 70 : 84); // arriba del precio
}

export async function drawDiseno(cv: HTMLCanvasElement, p: Producto, A: AjustesPublicos, o: OpcionesDiseno) {
  const [W, H] = FORMATOS[o.formato];
  cv.width = W; cv.height = H;
  const ctx = cv.getContext("2d")!;
  await document.fonts?.ready;
  const { D, T } = fuentes();
  const r = azar(o.semilla || 7);
  const { a, b, acc } = o.paleta;
  const off = o.sinPrecio ? 0 : pct(p);
  const etiqueta = off ? `-${off}% OFF` : (o.titular || "NUEVO").toUpperCase();
  const tit = (o.titular || "").toUpperCase();
  const word = palabra(p);
  const story = o.formato === "story", sq = o.formato === "square";
  const cy = H * (story ? 0.44 : sq ? 0.43 : 0.45);
  const marcaTienda = (color: string, y: number) => {
    ctx.fillStyle = color; ctx.textAlign = "center"; ctx.font = `800 26px ${T}`; ctx.letterSpacing = "8px";
    ctx.fillText((A.instagram ? "@" + A.instagram.replace(/^@/, "") : A.nombre || "").toUpperCase(), W / 2 + 4, y); ctx.letterSpacing = "0px"; ctx.textAlign = "left";
  };

  if (o.diseno === "rasgado") {
    // Papel claro a la izquierda, color a la derecha, borde rasgado
    ctx.fillStyle = b; ctx.fillRect(0, 0, W, H);
    const pts: [number, number][] = [];
    for (let y = -20; y <= H + 20; y += 26) pts.push([W * 0.5 + (r() - 0.5) * 46 + Math.sin(y / 170) * 18, y]);
    const lado = () => { ctx.beginPath(); ctx.moveTo(W, 0); pts.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.lineTo(W, H); ctx.closePath(); };
    ctx.save(); ctx.shadowColor = "rgba(0,0,0,.25)"; ctx.shadowBlur = 18; ctx.shadowOffsetX = -6;
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.moveTo(W, 0); pts.forEach(([x, y]) => ctx.lineTo(x - 10 - r() * 8, y)); ctx.lineTo(W, H); ctx.closePath(); ctx.fill(); ctx.restore();
    ctx.fillStyle = a; lado(); ctx.fill();
    // Textura de papel
    for (let i = 0; i < 1400; i++) { ctx.fillStyle = `rgba(0,0,0,${r() * 0.035})`; ctx.fillRect(r() * W, r() * H, 2, 2); }
    // Palabra gigante en dos líneas, de dos colores según el lado
    const mitad = Math.ceil(word.length / 2);
    const l1 = word.length > 5 ? word.slice(0, mitad) : word, l2 = word.length > 5 ? word.slice(mitad) : "";
    const size = ajustar(ctx, l1.length >= l2.length ? l1 : l2, W * 0.86, sq ? 300 : 380, "900", D);
    const y1 = cy - (l2 ? size * 0.12 : -size * 0.3), y2 = y1 + size * 0.86;
    for (const [color, clip] of [[a, "izq"], [b, "der"]] as const) {
      ctx.save();
      if (clip === "der") lado(); else { ctx.beginPath(); ctx.moveTo(0, 0); pts.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.lineTo(0, H); ctx.closePath(); }
      ctx.clip(); ctx.fillStyle = color; ctx.font = `900 ${size}px ${D}`; ctx.textAlign = "center";
      ctx.fillText(l1, W / 2 + 40, y1); if (l2) ctx.fillText(l2, W / 2 + 40, y2);
      ctx.restore();
    }
    // Palabra vertical pequeña
    ctx.save(); ctx.translate(110, y1 - size * 0.05); ctx.rotate(-Math.PI / 2); ctx.fillStyle = a; ctx.font = `900 ${Math.round(size * 0.3)}px ${D}`;
    ctx.textAlign = "right"; ctx.fillText(corto(o.titular), 0, 0); ctx.restore();
    await producto(ctx, p, o.recorte, W / 2, cy + size * 0.2, W * 0.86, H * (sq ? 0.42 : 0.36), -0.08);
    flecha(ctx, W * 0.1, H * (story ? 0.15 : 0.12), W * 0.32, cy - H * 0.06, 60, a);
    flecha(ctx, W * 0.86, H * (story ? 0.17 : 0.14), W * 0.68, cy - H * 0.05, -70, "#fff");
    cinta(ctx, etiqueta, W / 2, H * (story ? 0.11 : 0.08), a, "#fff", D);
    const topPie = pie(ctx, p, A, W, H, o.formato, { fg: "#111", mut: "#666", pill: "#1fa855", pillTxt: "#fff", precio: a }, o.sinPrecio);
    ctx.fillStyle = "#222"; ctx.font = `700 28px ${T}`; ctx.fillText(p.nombre.slice(0, 34), 70, topPie - 14);
    if (story) marcaTienda("#555", H - 22);
  }

  else if (o.diseno === "gigante") {
    ctx.fillStyle = a; ctx.fillRect(0, 0, W, H);
    const tc = claro(a) ? "#111" : "#fff";
    // Palabra repetida en contorno de fondo
    const size = ajustar(ctx, word, W * 1.05, 330, "900", D);
    ctx.font = `900 ${size}px ${D}`; ctx.textAlign = "center"; ctx.lineWidth = 3;
    for (let i = -1; i < Math.ceil(H / (size * 0.85)) + 1; i++) {
      ctx.strokeStyle = tc === "#fff" ? "rgba(255,255,255,.16)" : "rgba(0,0,0,.12)";
      ctx.strokeText(word, W / 2 + (i % 2 ? 60 : -60), i * size * 0.85 + size * 0.7);
    }
    ctx.fillStyle = tc; ctx.fillText(word, W / 2, cy - H * 0.12);
    await producto(ctx, p, o.recorte, W / 2, cy + H * 0.04, W * 0.95, H * 0.42, -0.22, "larga");
    // Sticker de precio
    ctx.save(); ctx.translate(W - 190, cy + H * (sq ? 0.12 : 0.16)); ctx.rotate(0.18);
    ctx.fillStyle = acc; ctx.beginPath();
    for (let i = 0; i < 28; i++) { const ang = (i / 28) * Math.PI * 2, rad = i % 2 ? 132 : 150; ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad); }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = claro(acc) ? "#111" : "#fff";
    textoEnCirculo(ctx, off ? `-${off}%` : (o.titular || "NUEVO").toUpperCase(), 132, D, off ? 64 : 52); ctx.restore();
    if (off && tit) cinta(ctx, tit, W / 2, H * (story ? 0.17 : 0.14), acc, claro(acc) ? "#111" : "#fff", D, -0.04);
    ctx.fillStyle = tc; ctx.font = `800 34px ${T}`; ctx.textAlign = "left"; ctx.letterSpacing = "4px";
    ctx.fillText(p.nombre.toUpperCase().slice(0, 30), 70, H * (story ? 0.12 : 0.09)); ctx.letterSpacing = "0px";
    pie(ctx, p, A, W, H, o.formato, { fg: tc, mut: tc === "#fff" ? "rgba(255,255,255,.7)" : "#555", pill: tc, pillTxt: a, precio: tc }, o.sinPrecio);
  }

  else if (o.diseno === "diagonal") {
    ctx.fillStyle = b; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = a; ctx.beginPath(); ctx.moveTo(0, H * 0.62); ctx.lineTo(W, H * 0.3); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
    ctx.fillStyle = shade(a, 25); ctx.beginPath(); ctx.moveTo(0, H * 0.66); ctx.lineTo(W, H * 0.34); ctx.lineTo(W, H * 0.37); ctx.lineTo(0, H * 0.69); ctx.closePath(); ctx.fill();
    ctx.fillStyle = a; ctx.font = `900 ${ajustar(ctx, word, W - 140, 210, "900", D)}px ${D}`; ctx.textAlign = "left";
    ctx.fillText(word, 70, H * (story ? 0.2 : 0.17));
    ctx.fillStyle = "#555"; ctx.font = `600 32px ${T}`; ctx.fillText(p.nombre.slice(0, 36), 74, H * (story ? 0.2 : 0.17) + 56);
    await producto(ctx, p, o.recorte, W * 0.52, cy + H * 0.03, W * 0.92, H * 0.4, -0.26, "larga");
    if (off || tit) cinta(ctx, etiqueta, W - 230, H * (story ? 0.27 : 0.24), acc, claro(acc) ? "#111" : "#fff", D, 0.08);
    const tc = claro(a) ? "#111" : "#fff";
    pie(ctx, p, A, W, H, o.formato, { fg: tc, mut: tc === "#fff" ? "rgba(255,255,255,.75)" : "#444", pill: "#1fa855", pillTxt: "#fff", precio: tc }, o.sinPrecio);
  }

  else if (o.diseno === "editorial") {
    ctx.fillStyle = b; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = a; ctx.lineWidth = 3; ctx.strokeRect(36, 36, W - 72, H - 72);
    ctx.fillStyle = a; ctx.textAlign = "center"; ctx.letterSpacing = "8px";
    const arriba = `${(p.marca || A.nombre || "").toUpperCase()} · ${(o.titular || "COLECCIÓN").toUpperCase()}`;
    let fsz = 30; do { ctx.font = `800 ${fsz}px ${T}`; fsz -= 1; } while (ctx.measureText(arriba).width > W - 160 && fsz > 16);
    ctx.fillText(arriba, W / 2 + 4, story ? 150 : 110); ctx.letterSpacing = "0px";
    ctx.beginPath(); ctx.arc(W / 2, cy, Math.min(W * 0.36, H * 0.24), 0, Math.PI * 2); ctx.fillStyle = shade(b, -14); ctx.fill();
    ctx.strokeStyle = a; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(W / 2, cy, Math.min(W * 0.4, H * 0.27), 0, Math.PI * 2); ctx.stroke();
    const nombre = p.nombre.length > 22 ? p.nombre.slice(0, 22) + "…" : p.nombre;
    ctx.fillStyle = "#1a1a1a"; ctx.font = `italic 700 ${ajustar(ctx, nombre, W - 180, 92, "italic 700", "Georgia, 'Times New Roman', serif")}px Georgia, 'Times New Roman', serif`;
    ctx.fillText(nombre, W / 2, story ? 290 : 220);
    await producto(ctx, p, o.recorte, W / 2, cy, W * 0.8, H * 0.36, -0.05);
    if (off) {
      ctx.save(); ctx.translate(W - 200, cy - H * 0.17); ctx.rotate(0.1);
      ctx.fillStyle = acc; ctx.beginPath(); ctx.arc(0, 0, 100, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = claro(acc) ? "#111" : "#fff"; ctx.textAlign = "center"; ctx.font = `900 54px ${D}`; ctx.fillText(`-${off}%`, 0, 18); ctx.restore();
    }
    pie(ctx, p, A, W, H, o.formato, { fg: "#1a1a1a", mut: "#777", pill: a, pillTxt: claro(a) ? "#111" : "#fff", precio: "#1a1a1a" }, o.sinPrecio);
  }

  else { // neon
    ctx.fillStyle = "#08080c"; ctx.fillRect(0, 0, W, H);
    const g = ctx.createRadialGradient(W / 2, cy, 10, W / 2, cy, W * 0.75);
    g.addColorStop(0, a + "cc"); g.addColorStop(0.45, a + "33"); g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // Piso de rejilla en perspectiva
    ctx.strokeStyle = a + "55"; ctx.lineWidth = 2;
    const piso = cy + H * 0.12;
    for (let i = -12; i <= 12; i++) { ctx.beginPath(); ctx.moveTo(W / 2 + i * 30, piso); ctx.lineTo(W / 2 + i * 220, H); ctx.stroke(); }
    for (let k = 0; k < 9; k++) { const y = piso + Math.pow(k / 8, 1.8) * (H - piso); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    ctx.save(); ctx.shadowColor = a; ctx.shadowBlur = 40; ctx.fillStyle = "#fff"; ctx.textAlign = "center";
    ctx.font = `900 ${ajustar(ctx, word, W - 120, 240, "900", D)}px ${D}`; ctx.fillText(word, W / 2, H * (story ? 0.2 : 0.17)); ctx.restore();
    await producto(ctx, p, o.recorte, W / 2, cy + H * 0.02, W * 0.85, H * 0.38, -0.12, "brillo", a);
    if (off || tit) cinta(ctx, etiqueta, W / 2, H * (story ? 0.07 : 0.05), acc, claro(acc) ? "#111" : "#fff", D, 0);
    pie(ctx, p, A, W, H, o.formato, { fg: "#fff", mut: "rgba(255,255,255,.65)", pill: "#1fa855", pillTxt: "#fff", precio: "#fff" }, o.sinPrecio);
  }
}
