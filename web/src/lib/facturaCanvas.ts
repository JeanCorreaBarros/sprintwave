"use client";
import { money } from "./format";
import { loadImg } from "./promoCanvas";

// Recibo de pedido tipo tirilla térmica (blanco y negro), como los de las tiendas de tenis.
export type DatosFactura = {
  id: string; fecha: string; estado: string;
  items: { nombre: string; marca?: string; talla: string; qty: number; precio: number; imagen?: string }[];
  total: number; ahorro: number;
  cliente: { nombre: string; celular?: string; ciudad: string; direccion: string };
};
export type OpcionesFactura = {
  logo: string;               // logo grande de arriba (catálogo o tienda). Vacío = el nombre en letra grande
  nombre: string;             // nombre de la tienda / catálogo
  sub: string;                // texto pequeño bajo el logo (ej: ESSENTIALS)
  lema: string;               // ESTILO • CALIDAD • ACTITUD
  marcaAgua?: { logo: string; nombre: string } | null; // la tienda (en catálogos que no son tenis)
  domicilio: number;
  /** escribe "¡GRATIS!" en la línea del domicilio */
  domicilioGratis?: boolean;
  mensaje: { titulo: string; texto: string };
  unidad: (n: number) => string;
};
export const MENSAJES: Record<string, { titulo: string; texto: string }> = {
  aceptado: { titulo: "¡Pedido Aceptado!", texto: "Gracias por tu compra.\n¡Estamos preparando tu pedido!" },
  pagado: { titulo: "¡Pago Recibido!", texto: "Gracias por tu compra.\nTu pedido ya está confirmado." },
  enviado: { titulo: "¡Pedido Enviado!", texto: "Tu pedido va en camino.\n¡Pronto lo tendrás contigo!" },
  entregado: { titulo: "¡Pedido Entregado!", texto: "Gracias por confiar en nosotros.\n¡Disfrútalo!" },
};

const W = 1080, X0 = 150, X1 = W - 150, IN = 40;   // papel de X0 a X1, margen interno IN
const fam = () => ({
  D: getComputedStyle(document.body).getPropertyValue("--font-archivo") || "Arial Black",
  T: "'Arial Narrow', 'Roboto Condensed', " + (getComputedStyle(document.body).getPropertyValue("--font-inter") || "Arial"),
});

function punteada(ctx: CanvasRenderingContext2D, y: number) {
  ctx.save(); ctx.strokeStyle = "#111"; ctx.lineWidth = 3; ctx.setLineDash([16, 10]);
  ctx.beginPath(); ctx.moveTo(X0 + 30, y); ctx.lineTo(X1 - 30, y); ctx.stroke(); ctx.restore();
}
function renglones(ctx: CanvasRenderingContext2D, t: string, max: number) {
  const out: string[] = []; let l = "";
  for (const w of t.split(/\s+/)) { const p = l ? l + " " + w : w; if (ctx.measureText(p).width > max && l) { out.push(l); l = w; } else l = p; }
  if (l) out.push(l);
  return out.length ? out : [""];
}
/** Ícono emoji convertido en silueta negra (estilo impresora térmica) */
function icono(ctx: CanvasRenderingContext2D, e: string, x: number, y: number, size: number) {
  ctx.save(); ctx.filter = "brightness(0)"; ctx.font = `${size}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`;
  ctx.textAlign = "center"; ctx.fillText(e, x, y); ctx.restore();
}
function barras(ctx: CanvasRenderingContext2D, id: string, y: number, h: number) {
  let s = [...id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0;
  const r = () => ((s = (s * 1103515245 + 12345) >>> 0) / 4294967296);
  let x = X0 + 50; const fin = X1 - 50;
  ctx.fillStyle = "#000";
  while (x < fin) { const w = 3 + Math.floor(r() * 6); if (r() > 0.3) ctx.fillRect(x, y, Math.min(w, fin - x), h); x += w + 2 + Math.floor(r() * 4); }
}

export async function drawFactura(cv: HTMLCanvasElement, d: DatosFactura, o: OpcionesFactura) {
  await document.fonts?.ready;
  const yFin = await pintar(document.createElement("canvas"), 6000);
  await pintar(cv, yFin);

  async function pintar(cv: HTMLCanvasElement, finPapel: number) {
    const H = finPapel + 60;
    cv.width = W; cv.height = H;
    const ctx = cv.getContext("2d")!;
    const { D, T } = fam();
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, W, H);

    // Ranura de la impresora
    ctx.fillStyle = "#e9e9e9"; ctx.strokeStyle = "#111"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(100, 14, W - 200, 104, 38); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#cfcfcf"; ctx.beginPath(); ctx.roundRect(124, 36, W - 248, 60, 26); ctx.fill();
    ctx.fillStyle = "#111"; ctx.beginPath(); ctx.roundRect(150, 48, W - 300, 30, 15); ctx.fill();

    // Papel (borde con contorno y dientes abajo)
    const top = 64;
    const papel = () => {
      ctx.beginPath(); ctx.moveTo(X0 + 12, top);
      ctx.lineTo(X1 - 12, top); ctx.quadraticCurveTo(X1 + 8, top + 300, X1, finPapel);
      const n = 26, paso = (X1 - X0) / n;
      for (let i = n; i > 0; i--) { ctx.lineTo(X0 + (i - 0.5) * paso, finPapel - 18); ctx.lineTo(X0 + (i - 1) * paso, finPapel); }
      ctx.quadraticCurveTo(X0 - 8, top + 300, X0 + 12, top); ctx.closePath();
    };
    papel(); ctx.fillStyle = "#fff"; ctx.fill(); ctx.strokeStyle = "#111"; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = "#111"; ctx.beginPath(); ctx.roundRect(150, 48, W - 300, 30, 15); ctx.fill(); // la ranura tapa el papel
    ctx.save(); papel(); ctx.clip();

    let y = top + 70;
    ctx.textAlign = "center"; ctx.fillStyle = "#000";
    // Logo grande (o el nombre en letra gruesa inclinada)
    let conLogo = false;
    if (o.logo) {
      try {
        const lg = await loadImg(o.logo); const h = 190, w = Math.min(lg.width * (h / lg.height), X1 - X0 - 80);
        const hh = lg.height * (w / lg.width);
        ctx.save(); ctx.filter = "grayscale(1) contrast(1.4)"; ctx.drawImage(lg, (W - w) / 2, y - 20, w, hh); ctx.restore();
        y += hh - 10; conLogo = true;
      } catch {}
    }
    if (!conLogo) {
      ctx.save(); ctx.translate(W / 2, y + 120); ctx.rotate(-0.06); ctx.transform(1, 0, -0.18, 1, 0, 0);
      let s = 170; do { ctx.font = `900 ${s}px ${D}`; s -= 6; } while (ctx.measureText(o.nombre.toUpperCase()).width > X1 - X0 - 70 && s > 50);
      ctx.fillText(o.nombre.toUpperCase(), 0, 0); ctx.restore();
      y += 160;
    }
    if (o.sub) {
      ctx.font = `800 36px ${T}`; ctx.letterSpacing = "12px"; ctx.fillText(o.sub.toUpperCase(), W / 2 + 6, y + 34); ctx.letterSpacing = "0px";
      const sw = Math.min(ctx.measureText(o.sub).width * 1.6 + 60, X1 - X0 - 100);
      ctx.fillRect(W / 2 - sw / 2, y + 48, sw, 3);
      y += 60;
    }
    y += 20; punteada(ctx, y); y += 70;

    // RECIBO DE PEDIDO con líneas a los lados
    ctx.font = `italic 900 58px ${D}`; const tt = "RECIBO DE PEDIDO";
    const tw = Math.min(ctx.measureText(tt).width, X1 - X0 - 200);
    ctx.fillText(tt, W / 2, y, X1 - X0 - 200);
    ctx.fillRect(X0 + 40, y - 20, W / 2 - tw / 2 - X0 - 60, 5); ctx.fillRect(W / 2 + tw / 2 + 20, y - 20, X1 - 40 - (W / 2 + tw / 2 + 20), 5);
    y += 30;

    // Marca de agua: foto del producto (y el logo de la tienda en catálogos que no son tenis)
    const foto = d.items.find((i) => i.imagen)?.imagen;
    if (foto) {
      try {
        const im = await loadImg(foto); const h = 380, w = im.width * (h / im.height);
        // Se aclara el fondo de la foto hasta blanco puro para que con "multiply" no deje un recuadro gris
        const tmp = document.createElement("canvas"); tmp.width = Math.round(w); tmp.height = h;
        const tc = tmp.getContext("2d")!; tc.filter = "grayscale(1) brightness(1.45) contrast(1.7)"; tc.drawImage(im, 0, 0, w, h);
        ctx.save(); ctx.globalAlpha = 0.16; ctx.globalCompositeOperation = "multiply";
        ctx.drawImage(tmp, X1 - w * 0.75, y - 20); ctx.restore();
      } catch {}
    }
    if (o.marcaAgua) {
      ctx.save(); ctx.globalAlpha = 0.06;
      let agua: HTMLImageElement | null = null;
      try { if (o.marcaAgua.logo) agua = await loadImg(o.marcaAgua.logo); } catch {}
      for (let yy = y + 500; yy < finPapel - 200; yy += 420) {
        ctx.save(); ctx.translate(W / 2, yy); ctx.rotate(-0.3); ctx.filter = "grayscale(1)";
        if (agua) { const h = 150, w = Math.min(agua.width * (h / agua.height), 560); ctx.drawImage(agua, -w / 2, -h / 2, w, h); }
        else { ctx.font = `900 110px ${D}`; ctx.fillText(o.marcaAgua.nombre.toUpperCase(), 0, 30); }
        ctx.restore();
      }
      ctx.restore();
    }

    // Cliente
    const fila = async (e: string, etiqueta: string, valor: string) => {
      icono(ctx, e, X0 + IN + 32, y + 40, 50);
      ctx.textAlign = "left"; ctx.font = `700 40px ${T}`; ctx.fillText(etiqueta, X0 + IN + 80, y + 36);
      const ex = X0 + IN + 80 + ctx.measureText(etiqueta).width + 20;
      ctx.font = `500 40px ${T}`;
      const ls = renglones(ctx, valor || "—", X1 - IN - ex);
      ls.forEach((l, i) => ctx.fillText(l, ex, y + 36 + i * 46));
      y += 62 + (ls.length - 1) * 46;
    };
    y += 10;
    await fila("👤", "Cliente:", d.cliente.nombre);
    await fila("📍", "Ciudad:", d.cliente.ciudad);
    await fila("🏠", "Dirección:", d.cliente.direccion);
    if (d.cliente.celular) await fila("📱", "Celular:", d.cliente.celular.replace(/(\d{3})(\d{3})(\d{4})/, "$1 $2 $3"));
    y += 6; punteada(ctx, y); y += 22;

    // Tabla de productos
    ctx.fillStyle = "#000"; ctx.beginPath(); ctx.roundRect(X0 + 26, y, X1 - X0 - 52, 64, 22); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = `800 34px ${T}`; ctx.letterSpacing = "1px";
    ctx.textAlign = "left"; ctx.fillText("DESCRIPCIÓN", X0 + IN + 20, y + 44);
    ctx.textAlign = "right"; ctx.fillText("TALLA / CANT.", X1 - IN - 10, y + 44); ctx.letterSpacing = "0px";
    y += 64; ctx.fillStyle = "#000";
    d.items.forEach((it, i) => {
      const der = `Talla ${it.talla}  –  ${o.unidad(it.qty)}`;
      ctx.font = `500 40px ${T}`; const dw = ctx.measureText(der).width;
      const ls = renglones(ctx, it.nombre, X1 - IN - dw - 40 - (X0 + IN + 10));
      ctx.textAlign = "left"; ls.forEach((l, k) => ctx.fillText(l, X0 + IN + 10, y + 52 + k * 44));
      ctx.textAlign = "right"; ctx.fillText(der, X1 - IN - 10, y + 52);
      y += 72 + (ls.length - 1) * 44;
      if (i < d.items.length - 1) ctx.fillRect(X0 + IN + 10, y - 4, X1 - X0 - 2 * IN - 20, 2);
    });
    y += 8; punteada(ctx, y); y += 20;

    // Domicilio
    if (o.domicilio > 0 || o.domicilioGratis) {
      icono(ctx, "🛵", X0 + IN + 60, y + 66, 84);
      ctx.textAlign = "left"; ctx.font = `800 46px ${T}`; ctx.fillText("Domicilio:", X0 + IN + 150, y + 62);
      ctx.textAlign = "right"; ctx.font = `900 50px ${T}`; ctx.fillText(o.domicilio > 0 ? money(o.domicilio) : "¡GRATIS!", X1 - IN - 10, y + 62);
      y += 100; punteada(ctx, y); y += 20;
    }
    if (d.ahorro > 0) {
      ctx.textAlign = "left"; ctx.font = `600 34px ${T}`; ctx.fillText("Ahorraste:", X0 + IN + 10, y + 40);
      ctx.textAlign = "right"; ctx.fillText(money(d.ahorro), X1 - IN - 10, y + 40); y += 60;
    }

    // Total
    ctx.fillStyle = "#000"; ctx.beginPath(); ctx.roundRect(X0 + 20, y, X1 - X0 - 40, 96, 28); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.textAlign = "left"; ctx.font = `800 42px ${T}`; ctx.fillText("TOTAL DEL PEDIDO", X0 + IN + 20, y + 62);
    ctx.textAlign = "right"; ctx.font = `900 62px ${T}`; ctx.fillText(money(d.total + o.domicilio), X1 - IN - 10, y + 70);
    y += 96 + 30; punteada(ctx, y); y += 40;

    // ¡Pedido Aceptado!
    ctx.fillStyle = "#000"; ctx.beginPath(); ctx.arc(X0 + IN + 75, y + 60, 60, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 16; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath(); ctx.moveTo(X0 + IN + 47, y + 62); ctx.lineTo(X0 + IN + 68, y + 84); ctx.lineTo(X0 + IN + 106, y + 40); ctx.stroke();
    ctx.fillStyle = "#000"; ctx.textAlign = "center"; ctx.font = `italic 900 70px ${T}`;
    const tx = (X0 + IN + 150 + X1 - IN) / 2;
    ctx.fillText(o.mensaje.titulo, tx, y + 78, X1 - IN - (X0 + IN + 150));
    const mw = Math.min(ctx.measureText(o.mensaje.titulo).width, X1 - IN - (X0 + IN + 150));
    ctx.lineWidth = 6; ctx.strokeStyle = "#000"; ctx.beginPath(); ctx.moveTo(tx - mw * 0.4, y + 108); ctx.quadraticCurveTo(tx, y + 92, tx + mw * 0.42, y + 102); ctx.stroke();
    y += 150;
    ctx.fillRect(X0 + 40, y + 10, 90, 5); ctx.fillRect(X1 - 130, y + 10, 90, 5);
    ctx.font = `italic 800 40px ${T}`;
    o.mensaje.texto.split("\n").forEach((l, i) => ctx.fillText(l, W / 2, y + 24 + i * 46, X1 - X0 - 300));
    y += 24 + o.mensaje.texto.split("\n").length * 46 + 10;

    // Franja con la tienda y su lema
    ctx.beginPath(); ctx.roundRect(X0 + 70, y, X1 - X0 - 140, 108, 40); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = `italic 900 42px ${T}`; ctx.letterSpacing = "6px";
    ctx.fillText(o.nombre.toUpperCase(), W / 2 + 3, y + 52, X1 - X0 - 200);
    if (o.lema) { ctx.font = `700 24px ${T}`; ctx.letterSpacing = "8px"; ctx.fillText(o.lema.toUpperCase(), W / 2 + 4, y + 88, X1 - X0 - 200); }
    ctx.letterSpacing = "0px"; ctx.fillStyle = "#000";
    y += 132;

    barras(ctx, d.id, y, 110); y += 140;
    ctx.font = `700 26px ${T}`; ctx.letterSpacing = "6px";
    const f = new Date(d.fecha);
    ctx.fillText(`#${d.id} · ${f.toLocaleDateString("es-CO")}`, W / 2, y); ctx.letterSpacing = "0px";
    ctx.restore();
    return y + 70;
  }
}
