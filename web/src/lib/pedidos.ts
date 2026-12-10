import "server-only";
import { conCandado, escribirSeguro } from "./archivo";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { DATA_DIR } from "./store";
import { getTienda } from "./catalogos";
import { limpiarCliente, validarCliente, type Cliente } from "./cliente";
import type { PremioPedido } from "./ruleta";
import { liberarPremio, usarPremio } from "./ruletaServer";
import { precioMasBarato } from "./ruleta";

export const PEDIDOS_DIR = path.join(DATA_DIR, "pedidos");

export type EstadoPedido = "nuevo" | "confirmado" | "pagado" | "enviado" | "entregado" | "cancelado";
export type LineaPedido = { id: string; nombre: string; marca: string; modelo: string; talla: string; qty: number; precio: number; precioAntes: number | null; imagen: string };
export type Pedido = {
  id: string;
  fecha: string;
  estado: EstadoPedido;
  items: LineaPedido[];
  pares: number;
  total: number;
  ahorro: number;
  /** suma de los productos antes del premio de la ruleta (solo pedidos con premio) */
  subtotal?: number;
  /** premio de la ruleta validado por el servidor */
  premio?: PremioPedido;
  cliente: Cliente;
  imagen: boolean;
  notaInterna?: string;
  /** ID del vendedor al que se le atribuye la venta (validado en el servidor; el dueño lo puede reasignar) */
  vendedor?: string;
  /** "link": llegó por el link del vendedor · "manual": lo asignó el dueño */
  vendedorOrigen?: "link" | "manual";
  /** catálogo del pedido (los pedidos viejos no lo tienen: son de tenis) */
  catalogo?: string;
  /** Conversación tienda ↔ cliente (opcional: los pedidos antiguos no la tienen) */
  mensajes?: Mensaje[];
  /** Cuántos mensajes ha visto cada lado */
  leidoCliente?: number;
  leidoTienda?: number;
  /** Suscripciones de notificaciones del navegador del cliente */
  push?: SuscripcionPush[];
};
export type Mensaje = { de: "tienda" | "cliente"; texto: string; fecha: string };
export type SuscripcionPush = { endpoint: string; keys: { p256dh: string; auth: string } };

const ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function nuevoId(n = 8) {
  let s = "";
  for (const b of crypto.randomBytes(n)) s += ALPHA[b % ALPHA.length];
  return s;
}
export const idValido = (id: string) => /^[A-Z2-9]{8}$/.test(id);


/** Crea el pedido recalculando TODO en el servidor (nunca se confía en precios del navegador) */
export async function crearPedido(input: { items?: { id: string; talla: string; qty: number }[]; cliente?: Record<string, string>; catalogo?: string; premio?: string; premioPara?: string }, dispositivo = "", vendedor?: string): Promise<{ pedido: Pedido; avisoPremio?: string }> {
  const raw = Array.isArray(input.items) ? input.items.slice(0, 30) : [];
  if (!raw.length) throw new Error("El pedido está vacío");
  const cliente = limpiarCliente(input.cliente || {});
  const errores = Object.values(validarCliente(cliente));
  if (errores.length) throw new Error(`Completa tus datos: ${errores[0]}`);
  const catalogo = String(input.catalogo || "tenis");
  const tienda = await getTienda(catalogo);
  if (!tienda) throw new Error("Este catálogo no está disponible");
  const { productos } = tienda;
  const byId = new Map(productos.map((p) => [p.id, p]));
  const items: LineaPedido[] = [];
  for (const it of raw) {
    const p = byId.get(String(it.id));
    if (!p) continue;
    const t = p.tallas.find((x) => x.talla === String(it.talla));
    if (!t || t.stock <= 0) continue;
    const qty = Math.min(Math.max(Math.floor(Number(it.qty) || 1), 1), Math.min(t.stock, 20));
    items.push({ id: p.id, nombre: p.nombre, marca: p.marca, modelo: p.modelo, talla: t.talla, qty, precio: t.precio, precioAntes: t.precioAntes, imagen: p.imagenes[0] || "" });
  }
  if (!items.length) throw new Error("Los productos ya no están disponibles");
  const pedido: Pedido = {
    id: nuevoId(),
    fecha: new Date().toISOString(),
    estado: "nuevo",
    items,
    pares: items.reduce((a, l) => a + l.qty, 0),
    total: items.reduce((a, l) => a + l.precio * l.qty, 0),
    ahorro: items.reduce((a, l) => a + ((l.precioAntes || l.precio) - l.precio) * l.qty, 0),
    cliente,
    imagen: false,
    catalogo,
    // el vendedor lo decide el servidor (referencia firmada del link), nunca un campo del cuerpo de la petición
    ...(vendedor ? { vendedor, vendedorOrigen: "link" as const } : {}),
  };
  // Premio de la ruleta: el servidor lo valida (firma, registro, vencimiento, un solo uso) y calcula el descuento él mismo
  let avisoPremio: string | undefined;
  // del navegador solo se toma el CÓDIGO; tipo, valor y descuento salen del registro del servidor
  if (typeof input.premio === "string" && input.premio) {
    // el descuento vale por un solo par: el más barato del pedido (precio que puso el servidor, no el navegador)
    // el cliente elige a qué par aplicarlo ("id|talla"); el precio es el del servidor. Si no eligió o no está, el más barato.
    const [pid, ptalla] = typeof input.premioPara === "string" ? input.premioPara.slice(0, 200).split("|") : [];
    const elegido = items.find((l) => l.id === pid && l.talla === ptalla);
    const r = await usarPremio(input.premio, pedido.total, elegido ? elegido.precio : precioMasBarato(items), pedido.id, dispositivo);
    if ("error" in r) avisoPremio = r.error;
    else {
      pedido.subtotal = pedido.total;
      pedido.premio = r.premio;
      pedido.total -= r.premio.descuento;
      pedido.ahorro += r.premio.descuento;
    }
  }
  try {
    await fs.mkdir(PEDIDOS_DIR, { recursive: true });
    await escribirSeguro(path.join(PEDIDOS_DIR, pedido.id + ".json"), JSON.stringify(pedido, null, 2));
  } catch (e) {
    if (pedido.premio) await liberarPremio(pedido.premio.codigo, pedido.id).catch(() => {});
    throw e;
  }
  return { pedido, avisoPremio };
}

export async function getPedido(id: string): Promise<Pedido | null> {
  if (!idValido(id)) return null;
  try { return JSON.parse(await fs.readFile(path.join(PEDIDOS_DIR, id + ".json"), "utf8")); } catch { return null; }
}
/** Cambios a un mismo pedido, uno a la vez (cliente y tienda escribiendo al mismo tiempo no se pisan) */
export const conPedido = <T>(id: string, fn: () => Promise<T>) => conCandado("pedido:" + id, fn);

export async function savePedido(p: Pedido) {
  await escribirSeguro(path.join(PEDIDOS_DIR, p.id + ".json"), JSON.stringify(p, null, 2));
}
export async function listPedidos(): Promise<Pedido[]> {
  let files: string[] = [];
  try { files = await fs.readdir(PEDIDOS_DIR); } catch {}
  const out: Pedido[] = [];
  for (const f of files.filter((x) => x.endsWith(".json"))) {
    try { out.push(JSON.parse(await fs.readFile(path.join(PEDIDOS_DIR, f), "utf8"))); } catch {}
  }
  return out.sort((a, b) => b.fecha.localeCompare(a.fecha));
}

/** Token firmado para que el navegador que creó el pedido suba su comprobante */
export function uploadToken(id: string) {
  return crypto.createHmac("sha256", process.env.AUTH_SECRET || process.env.ADMIN_PASSWORD || "x").update("img." + id).digest("base64url");
}

/** Llave del cliente: solo el navegador que hizo el pedido la tiene (para leer y responder mensajes) */
export function clienteToken(id: string) {
  return crypto.createHmac("sha256", process.env.AUTH_SECRET || process.env.ADMIN_PASSWORD || "x").update("cli." + id).digest("base64url").slice(0, 24);
}
export function tokenValido(id: string, tok: unknown) {
  const t = String(tok || ""), good = clienteToken(id);
  return t.length === good.length && crypto.timingSafeEqual(Buffer.from(t), Buffer.from(good));
}
/** Lo que ve el cliente de su conversación (nunca notas internas ni datos del panel) */
export function vistaCliente(p: Pedido) {
  const mensajes = p.mensajes || [];
  const nuevos = mensajes.slice(p.leidoCliente || 0).filter((m) => m.de === "tienda").length;
  return { id: p.id, estado: p.estado, fecha: p.fecha, total: p.total, pares: p.pares, premio: p.premio ? { texto: p.premio.texto, tipo: p.premio.tipo, descuento: p.premio.descuento } : null, mensajes, nuevos, notificaciones: (p.push || []).length > 0 };
}
