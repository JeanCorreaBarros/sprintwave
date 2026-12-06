import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import { DATA_DIR } from "./store";
import { listPedidos, type Pedido } from "./pedidos";
import { normalizarCelular, type Cliente } from "./cliente";

/**
 * Base de clientes: se arma sola con cada pedido (data/clientes.json) y se completa con el historial
 * de pedidos. Si borras un pedido, el cliente sigue en la base.
 */
const ARCHIVO = path.join(DATA_DIR, "clientes.json");

export type ClienteGuardado = {
  nombre: string; celular: string; ciudad: string; direccion: string;
  /** notas del dueño sobre el cliente (talla, gustos, si paga a tiempo…) */
  notas: string;
  creado: string; actualizado: string;
  /** lo editaste tú: los pedidos nuevos ya no cambian el nombre */
  editado?: boolean;
};
type Base = Record<string, ClienteGuardado>;

const slug = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
/** Llave del cliente: su celular; si no tiene, su nombre */
export function claveCliente(c: Partial<Cliente>, respaldo = "") {
  const cel = normalizarCelular(c.celular || "");
  if (/^3\d{9}$/.test(cel)) return cel;
  const n = slug(c.nombre || "");
  return n ? `n-${n}` : `p-${respaldo}`;
}
export const claveValida = (k: string) => /^(3\d{9}|n-[a-z0-9-]{1,80}|p-[A-Z2-9]{8})$/.test(k);

async function leer(): Promise<Base> {
  try { return JSON.parse(await fs.readFile(ARCHIVO, "utf8")); } catch { return {}; }
}
async function escribir(b: Base) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmp = ARCHIVO + ".tmp";
  await fs.writeFile(tmp, JSON.stringify(b, null, 1));
  await fs.rename(tmp, ARCHIVO);
}

// una escritura a la vez (dos pedidos al mismo tiempo no se pisan)
let cola: Promise<unknown> = Promise.resolve();
const enCola = <T>(f: () => Promise<T>) => { const r = cola.then(f, f); cola = r.catch(() => {}); return r; };

/** Guarda / actualiza el cliente de un pedido (al crearlo o al editar sus datos) */
export const registrarCliente = (p: Pick<Pedido, "id" | "fecha" | "cliente">) => enCola(async () => {
  const k = claveCliente(p.cliente, p.id);
  const b = await leer();
  const ya = b[k];
  const c = p.cliente;
  b[k] = {
    nombre: ya?.editado && ya.nombre ? ya.nombre : c.nombre || ya?.nombre || "",
    celular: normalizarCelular(c.celular) || ya?.celular || "",
    ciudad: c.ciudad || ya?.ciudad || "",
    direccion: c.direccion || ya?.direccion || "",
    notas: ya?.notas || "",
    creado: ya?.creado || p.fecha,
    actualizado: new Date().toISOString(),
    ...(ya?.editado ? { editado: true } : {}),
  };
  await escribir(b);
});

/** Lo editas tú desde "Clientes" */
export const editarCliente = (k: string, d: Partial<Pick<ClienteGuardado, "nombre" | "ciudad" | "direccion" | "notas">>) => enCola(async () => {
  const b = await leer();
  const ahora = new Date().toISOString();
  const x = b[k] || { nombre: "", celular: /^3\d{9}$/.test(k) ? k : "", ciudad: "", direccion: "", notas: "", creado: ahora, actualizado: ahora };
  const t = (v: unknown, n: number) => String(v ?? "").replace(/[\u0000-\u0009\u000b-\u001f]/g, " ").trim().slice(0, n);
  if (d.nombre !== undefined) x.nombre = t(d.nombre, 80);
  if (d.ciudad !== undefined) x.ciudad = t(d.ciudad, 60);
  if (d.direccion !== undefined) x.direccion = t(d.direccion, 160);
  if (d.notas !== undefined) x.notas = t(d.notas, 1000);
  x.editado = true; x.actualizado = ahora;
  b[k] = x;
  await escribir(b);
  return x;
});

export type PedidoCliente = { id: string; fecha: string; estado: string; total: number; pares: number; items: { nombre: string; talla: string; qty: number; imagen: string }[] };
export type FichaCliente = ClienteGuardado & {
  clave: string;
  pedidos: PedidoCliente[];
  totalComprado: number;   // sin cancelados
  pares: number;
  ultimo: string;          // fecha del último pedido
  tallas: string[];        // tallas que más pide
};

/** Todos los clientes con su historial (base guardada + pedidos que existen) */
export async function listarClientes(filtro: (p: Pedido) => boolean = () => true): Promise<FichaCliente[]> {
  const base = await leer();
  const pedidos = (await listPedidos()).filter(filtro);
  const m = new Map<string, FichaCliente>();
  const ficha = (k: string, g: ClienteGuardado): FichaCliente => ({ ...g, clave: k, pedidos: [], totalComprado: 0, pares: 0, ultimo: "", tallas: [] });
  for (const [k, g] of Object.entries(base)) m.set(k, ficha(k, g));
  const tallas = new Map<string, Record<string, number>>();
  // listPedidos viene del más nuevo al más viejo
  for (const p of pedidos) {
    const k = claveCliente(p.cliente, p.id);
    let f = m.get(k);
    if (!f) {
      f = ficha(k, { nombre: p.cliente.nombre, celular: normalizarCelular(p.cliente.celular), ciudad: p.cliente.ciudad, direccion: p.cliente.direccion, notas: "", creado: p.fecha, actualizado: p.fecha });
      m.set(k, f);
    }
    f.pedidos.push({ id: p.id, fecha: p.fecha, estado: p.estado, total: p.total, pares: p.pares, items: p.items.map((i) => ({ nombre: i.nombre, talla: i.talla, qty: i.qty, imagen: i.imagen })) });
    if (p.estado !== "cancelado") {
      f.totalComprado += p.total; f.pares += p.pares;
      const t = tallas.get(k) || {};
      for (const i of p.items) t[i.talla] = (t[i.talla] || 0) + i.qty;
      tallas.set(k, t);
    }
    if (!f.ultimo) f.ultimo = p.fecha;
    if (p.fecha < f.creado) f.creado = p.fecha;
  }
  for (const [k, t] of tallas) { const f = m.get(k); if (f) f.tallas = Object.entries(t).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([x]) => x); }
  return [...m.values()].sort((a, b) => (b.ultimo || b.actualizado).localeCompare(a.ultimo || a.actualizado));
}

/** Borra clientes que no tienen ningún pedido (los que tienen historial no se borran nunca) */
export const borrarClientes = (claves: string[]) => enCola(async () => {
  const conPedidos = new Set((await listPedidos()).map((p) => claveCliente(p.cliente, p.id)));
  const b = await leer();
  const borrados = claves.filter((k) => b[k] && !conPedidos.has(k));
  for (const k of borrados) delete b[k];
  if (borrados.length) await escribir(b);
  return borrados;
});
