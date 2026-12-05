import "server-only";
import crypto from "node:crypto";
import fs from "node:fs/promises";

/**
 * Escritura segura: primero a un archivo temporal y luego se reemplaza de un solo golpe.
 * Si el servidor se apaga a mitad de camino, el archivo viejo queda intacto (nunca queda un JSON a medias).
 */
export async function escribirSeguro(file: string, data: string | Uint8Array) {
  const tmp = `${file}.${crypto.randomBytes(4).toString("hex")}.tmp`;
  await fs.writeFile(tmp, data);
  try { await fs.rename(tmp, file); }
  catch (e) { await fs.rm(tmp, { force: true }).catch(() => {}); throw e; }
}

/** Una operación a la vez por llave (ej. el mismo pedido): leer → cambiar → guardar sin pisarse */
const colas = new Map<string, Promise<unknown>>();
export function conCandado<T>(llave: string, fn: () => Promise<T>): Promise<T> {
  const antes = colas.get(llave) || Promise.resolve();
  const r = antes.then(fn, fn);
  const fin = r.catch(() => {});
  colas.set(llave, fin);
  fin.then(() => { if (colas.get(llave) === fin) colas.delete(llave); });
  return r;
}
