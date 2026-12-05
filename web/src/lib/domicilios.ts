// Valor del domicilio por zona (Barranquilla, Soledad…). Se calcula con la ciudad / dirección del cliente.

export type ZonaDomicilio = {
  id: string;
  nombre: string;
  valor: number;
  /** otras formas en que el cliente escribe la zona (b/quilla, bquilla…) */
  alias: string[];
};
export type ConfigDomicilios = {
  zonas: ZonaDomicilio[];
  /** ciudades que no están en la lista: valor fijo, o vacío = "por confirmar" */
  otras: number | null;
};

/**
 * Valores de arranque (estimados de mensajería local en el Atlántico, a ajustar en el panel):
 * dentro de Barranquilla un domicilio en moto suele estar entre $6.000 y $10.000;
 * Soledad, por la distancia desde Barranquilla, entre $8.000 y $12.000.
 */
export const DOMICILIOS_DEFAULT: ConfigDomicilios = {
  zonas: [
    { id: "barranquilla", nombre: "Barranquilla", valor: 8000, alias: ["b/quilla", "bquilla", "baq", "quilla", "barranquila"] },
    { id: "soledad", nombre: "Soledad", valor: 10000, alias: ["soledad atlantico"] },
  ],
  otras: null,
};

/** minúsculas, sin tildes ni signos */
export const normal = (s: string) => (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9/ ]+/g, " ").replace(/\s+/g, " ").trim();

/** Zona según lo que escribió el cliente: primero su ciudad y, si no, su dirección */
export function zonaDe(cfg: ConfigDomicilios, ciudad: string, direccion = "") {
  const buscar = (txt: string) => {
    const t = ` ${normal(txt)} `;
    if (!t.trim()) return null;
    let mejor: { z: ZonaDomicilio; largo: number } | null = null;
    for (const z of cfg.zonas) {
      for (const a of [z.nombre, ...z.alias].map(normal).filter(Boolean)) {
        if (t.includes(` ${a} `) && (!mejor || a.length > mejor.largo)) mejor = { z, largo: a.length };
      }
    }
    return mejor?.z || null;
  };
  return buscar(ciudad) || buscar(direccion);
}

export type Domicilio = { zona: string; valor: number | null; gratis: boolean };

/** Cuánto vale el domicilio de este pedido (gratis si lleva los pares necesarios) */
export function calcularDomicilio(cfg: ConfigDomicilios, cliente: { ciudad?: string; direccion?: string }, pares: number, gratisDesde = 0): Domicilio {
  const z = zonaDe(cfg, cliente.ciudad || "", cliente.direccion || "");
  const zona = z?.nombre || (cliente.ciudad || "").trim() || "tu ciudad";
  if (gratisDesde > 0 && pares >= gratisDesde) return { zona, valor: 0, gratis: true };
  return { zona, valor: z ? z.valor : cfg.otras, gratis: false };
}

const plata = (v: unknown) => Math.max(0, Math.min(Math.round(Number(String(v ?? "").replace(/[^\d]/g, "")) || 0), 1e7));
const txt = (v: unknown, n: number) => String(v ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n);

export function limpiarDomicilios(v: unknown): ConfigDomicilios {
  const r = (v && typeof v === "object" ? v : {}) as Partial<ConfigDomicilios>;
  const zonas = (Array.isArray(r.zonas) ? r.zonas : DOMICILIOS_DEFAULT.zonas).slice(0, 40).map((z, i) => ({
    id: txt(z?.id, 30).replace(/[^\w-]/g, "") || `z${i}`,
    nombre: txt(z?.nombre, 50),
    valor: plata(z?.valor),
    alias: (Array.isArray(z?.alias) ? z.alias : []).map((a: unknown) => txt(a, 40)).filter(Boolean).slice(0, 15),
  })).filter((z) => z.nombre);
  const otras = r.otras === null || r.otras === undefined || String(r.otras).trim() === "" ? null : plata(r.otras);
  return { zonas, otras };
}
