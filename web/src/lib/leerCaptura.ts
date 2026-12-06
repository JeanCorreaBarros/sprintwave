"use client";
/**
 * Lee el texto de una captura del proveedor SIN IA: reconocimiento de texto (OCR) en el propio navegador.
 * La captura nunca sale de tu computador o celular.
 */
import type { Caja } from "./recorteCaptura";

export type DatosCaptura = { nombre: string; marca: string; tallas: string[]; costo: number; domiProveedor: boolean };

const MARCAS = [
  "New Balance", "Under Armour", "Louis Vuitton", "Alexander McQueen", "Onitsuka Tiger", "Off White", "Golden Goose",
  "Nike", "Jordan", "Adidas", "Vans", "Puma", "Reebok", "Converse", "Asics", "Fila", "Skechers", "Balenciaga", "Gucci",
  "Dior", "Prada", "Lacoste", "Hoka", "Salomon", "Crocs", "Timberland", "Diesel", "Tommy", "Versace", "Valentino",
  "Burberry", "Yeezy", "Mizuno", "Saucony", "Brooks", "Kappa", "Umbro", "Le Coq Sportif", "Dc", "Bape", "Amiri", "Rick Owens",
];

// un solo lector para todas las capturas (cargarlo tarda unos segundos la primera vez)
let lector: Promise<import("tesseract.js").Worker> | null = null;
function obtenerLector() {
  lector ??= import("tesseract.js").then(({ createWorker }) => createWorker("spa")).catch((e) => { lector = null; throw e; });
  return lector;
}

/** Recorta la zona del texto (debajo de la foto), la pasa a letras negras sobre blanco y la agranda para leer mejor */
async function zonaTexto(f: Blob, foto: Caja | null): Promise<HTMLCanvasElement> {
  const bmp = await createImageBitmap(f);
  // si no se encontró la foto, el texto suele estar en la parte de abajo
  const completa = !foto || foto.h > 0.97;
  const y0 = completa ? 0.55 : Math.min(0.95, foto.y + foto.h);
  const x0 = completa ? 0 : foto.x, ancho = completa ? 1 : foto.w;
  const sx = Math.round(x0 * bmp.width), sy = Math.round(y0 * bmp.height);
  const sw = Math.max(10, Math.round(ancho * bmp.width)), sh = Math.max(10, bmp.height - sy);
  const k = Math.min(3, Math.max(1, 1600 / sw));
  const cv = document.createElement("canvas"); cv.width = Math.round(sw * k); cv.height = Math.round(sh * k);
  const cx = cv.getContext("2d", { willReadFrequently: true })!;
  cx.drawImage(bmp, sx, sy, sw, sh, 0, 0, cv.width, cv.height);
  const img = cx.getImageData(0, 0, cv.width, cv.height), d = img.data;
  // fondo oscuro del chat → se invierte para que quede texto oscuro sobre blanco
  let suma = 0; for (let i = 0; i < d.length; i += 16) suma += d[i] + d[i + 1] + d[i + 2];
  const oscuro = suma / (d.length / 16) / 3 < 110;
  for (let i = 0; i < d.length; i += 4) {
    let v = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2];
    if (oscuro) v = 255 - v;
    v = v < 150 ? 0 : 255;
    d[i] = d[i + 1] = d[i + 2] = v;
  }
  cx.putImageData(img, 0, 0);
  return cv;
}

/** Lee la captura y saca nombre, marca, tallas, precio mayorista y si trae domicilio */
export async function leerCaptura(f: Blob, foto: Caja | null): Promise<DatosCaptura> {
  const [w, cv] = await Promise.all([obtenerLector(), zonaTexto(f, foto)]);
  const { data } = await w.recognize(cv);
  return interpretar(data.text);
}

const sinTildes = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const esTelefono = (l: string) => (l.replace(/\D/g, "").match(/3\d{9}/) ?? []).length > 0 || /^\W*\+?\d[\d\s-]{8,}/.test(l);

/** Saca los datos del texto leído (tolera los errores típicos del OCR) */
export function interpretar(texto: string): DatosCaptura {
  const lineas = texto.split(/\n+/).map((l) => l.replace(/\s+/g, " ").trim()).filter((l) => /[a-z0-9]/i.test(l));
  const iTallas = lineas.findIndex((l) => /tal+as?\b|tallas?\s*[:;]/i.test(sinTildes(l)));
  const iPrecio = lineas.findIndex((l) => /precio|mayor|\$\s*\d|\d\s*mil\b/i.test(sinTildes(l)));

  // tallas: "36,37,38" o rangos "36 al 40" / "36-40"
  const tallas: string[] = [];
  const tTxt = iTallas >= 0 ? lineas[iTallas].replace(/^.*?tal+as?\s*[:;.]?/i, "") : "";
  const conRangos = tTxt.replace(/(\d{2})\s*(?:al|a|-|–|hasta)\s*(\d{2})/gi, (_, a, b) => {
    const x = +a, y = +b; return y > x && y - x <= 15 ? Array.from({ length: y - x + 1 }, (_, i) => x + i).join(",") : `${a},${b}`;
  });
  for (const m of conRangos.matchAll(/\d{2}(?:[.,]5|½)?/g)) {
    const t = m[0].replace(",", ".").replace("½", ".5");
    if (+t >= 15 && +t <= 50 && !tallas.includes(t)) tallas.push(t);
  }

  // precio: "$110mil", "$95.000", "125k" (el OCR a veces lee el $ como S)
  let costo = 0;
  const pTxt = iPrecio >= 0 ? lineas[iPrecio] : "";
  const pm = pTxt.replace(/(^|\s)[sS](?=\d)/g, "$1$").match(/(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d+)?)\s*(mil|k|m\b)?/i);
  if (pm) {
    const crudo = pm[1];
    let n = /[.,]\d{3}$/.test(crudo) ? +crudo.replace(/[.,]/g, "") : +crudo.replace(",", ".");
    if (pm[2] || n < 1000) n *= 1000;
    costo = Math.min(Math.round(n), 1e8);
  }

  // domicilio incluido
  const todo = sinTildes(lineas.join(" "));
  const domiProveedor = /domi|domicilio|envio\s*gratis|envio\s*incluido/.test(todo) && !/sin\s*domi|no\s*incl|domi\s*aparte|\+\s*domi|domi\s*no/.test(todo);

  // nombre: la primera línea con letras antes de las tallas que no es teléfono ni dato
  const fin = iTallas >= 0 ? iTallas : iPrecio >= 0 ? iPrecio : lineas.length;
  const cand = lineas.slice(0, fin).find((l) => !esTelefono(l) && (l.match(/[a-záéíóúñ]/gi) ?? []).length >= 3 && !/precio|domi|talla/i.test(sinTildes(l)))
    ?? lineas.find((l) => !esTelefono(l) && !/precio|domi|talla/i.test(sinTildes(l))) ?? "";
  const limpio = cand.replace(/[^\p{L}\p{N} .'&/+-]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 120);
  let marca = "", nombre = limpio;
  const bajo = sinTildes(limpio);
  const mk = MARCAS.find((m) => bajo.startsWith(sinTildes(m) + " ") || bajo === sinTildes(m));
  if (mk) { marca = mk; nombre = limpio.slice(mk.length).trim(); }
  else if (limpio.includes(" ")) { marca = limpio.split(" ")[0]; nombre = limpio.slice(marca.length).trim(); marca = marca[0].toUpperCase() + marca.slice(1).toLowerCase(); }

  return { nombre: nombre.slice(0, 80), marca: marca.slice(0, 40), tallas: tallas.slice(0, 25), costo, domiProveedor };
}
