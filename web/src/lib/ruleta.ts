// Ruleta de premios: tipos, valores de arranque y cálculos que sirven en el panel, la tienda y el servidor.
// Los PESOS (probabilidades) solo viven en el servidor y en el panel: al navegador del cliente le llega RuletaPublica.

export type TipoPremio = "envio" | "pct" | "monto" | "nada";
export type PremioRuleta = {
  id: string;
  texto: string;
  tipo: TipoPremio;
  /** % (pct) o pesos (monto); en envío y "nada" no se usa */
  valor: number;
  color: string;
  /** peso relativo: la probabilidad es peso / suma de pesos */
  peso: number;
};
export type ConfigRuleta = {
  activa: boolean;
  titulo: string;
  /** horas que espera un cliente para volver a girar */
  esperaHoras: number;
  /** true = cada cliente / IP gira una sola vez para siempre (hasta que reinicies los giros) */
  soloUnaVez?: boolean;
  /** días que dura el premio ganado */
  diasPremio: number;
  /** compra mínima para usar el premio (0 = sin mínimo) */
  compraMinima: number;
  premios: PremioRuleta[];
  /** términos y condiciones propios (uno por línea). Vacío = los automáticos */
  terminos?: string;
};
/** Lo único de la ruleta que ve el cliente: textos y colores (sin pesos) */
export type RuletaPublica = { activa: boolean; titulo: string; casillas: { texto: string; color: string }[]; compraMinima: number;
  /** reglas para los términos y condiciones (no incluye probabilidades) */
  esperaHoras?: number; soloUnaVez?: boolean; diasPremio?: number;
  /** términos propios del dueño (uno por línea); vacío = automáticos */
  terminos?: string };
/** Premio ganado, tal como lo guarda el navegador (el servidor tiene el registro real) */
export type PremioGanado = { codigo: string; texto: string; tipo: Exclude<TipoPremio, "nada">; valor: number; vence: string; compraMinima: number };
/** Premio aplicado a un pedido */
export type PremioPedido = { codigo: string; texto: string; tipo: Exclude<TipoPremio, "nada">; valor: number; descuento: number };

export const TIPOS_PREMIO: [TipoPremio, string][] = [["envio", "Domicilio gratis"], ["pct", "% de descuento"], ["monto", "$ de descuento"], ["nada", "Sin premio"]];

export const RULETA_DEFAULT: ConfigRuleta = {
  activa: false,
  titulo: "¡Gira y gana!",
  esperaHoras: 24,
  soloUnaVez: false,
  diasPremio: 3,
  compraMinima: 0,
  premios: [
    { id: "envio", texto: "Domicilio gratis", tipo: "envio", valor: 0, color: "#16a34a", peso: 20 },
    { id: "p5", texto: "5% OFF", tipo: "pct", valor: 5, color: "#2563eb", peso: 25 },
    { id: "nada1", texto: "Sigue intentando", tipo: "nada", valor: 0, color: "#6b7280", peso: 25 },
    { id: "p10", texto: "10% OFF", tipo: "pct", valor: 10, color: "#db2777", peso: 10 },
    { id: "m10", texto: "$10.000 OFF", tipo: "monto", valor: 10000, color: "#f59e0b", peso: 10 },
    { id: "nada2", texto: "Sigue intentando", tipo: "nada", valor: 0, color: "#111111", peso: 10 },
  ],
};

const txt = (v: unknown, n: number) => String(v ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n);
const num = (v: unknown, min: number, max: number, d: number) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(Math.max(n, min), max) : d;
};
const color = (v: unknown) => (/^#[0-9a-f]{6}$/i.test(String(v)) ? String(v).toLowerCase() : "#111111");

export function limpiarRuleta(v: unknown): ConfigRuleta {
  const r = (v && typeof v === "object" ? v : {}) as Partial<ConfigRuleta>;
  const ids = new Set<string>();
  const premios = (Array.isArray(r.premios) ? r.premios : RULETA_DEFAULT.premios).slice(0, 12).map((p, i) => {
    const tipo = (TIPOS_PREMIO.map((t) => t[0]).includes(p?.tipo as TipoPremio) ? p.tipo : "nada") as TipoPremio;
    let id = txt(p?.id, 20).replace(/[^\w-]/g, "") || `p${i}`;
    while (ids.has(id)) id += "x";
    ids.add(id);
    return {
      id,
      texto: txt(p?.texto, 24) || "Premio",
      tipo,
      // % entre 1 y 90; $ entre 1.000 y 10.000.000; los demás tipos no llevan valor
      valor: tipo === "pct" ? Math.round(num(p?.valor, 1, 90, 5)) : tipo === "monto" ? Math.round(num(p?.valor, 1000, 1e7, 10000)) : 0,
      color: color(p?.color),
      peso: Math.round(num(p?.peso, 0, 1000, 0) * 100) / 100,
    };
  });
  return {
    activa: r.activa === true,
    titulo: txt(r.titulo, 40) || RULETA_DEFAULT.titulo,
    esperaHoras: Math.round(num(r.esperaHoras, 1, 24 * 90, 24)),
    soloUnaVez: r.soloUnaVez === true,
    diasPremio: Math.round(num(r.diasPremio, 1, 90, 3)),
    compraMinima: Math.round(num(r.compraMinima, 0, 1e8, 0)),
    premios,
    terminos: limpiarTerminos(r.terminos),
  };
}

/** Términos propios: texto plano, hasta 30 líneas y 4.000 letras (sin caracteres de control) */
function limpiarTerminos(v: unknown) {
  return String(v ?? "").replace(/\r/g, "").replace(/[\u0000-\u0009\u000b-\u001f]/g, " ")
    .split("\n").map((l) => l.trim().slice(0, 400)).filter(Boolean).slice(0, 30).join("\n").slice(0, 4000);
}
/** Términos en lista: los propios (quitando numeración "1." o viñetas) o, si no hay, los automáticos */
export function listaTerminos(r: Pick<RuletaPublica, "terminos" | "esperaHoras" | "soloUnaVez" | "diasPremio" | "compraMinima">) {
  const propios = (r.terminos || "").split("\n").map((l) => l.replace(/^\s*(\d+[.)-]|[-•*])\s*/, "").trim()).filter(Boolean);
  return propios.length ? propios : terminosAuto(r);
}
const pesos = (n: number) => "$" + Math.round(n).toLocaleString("es-CO");
/** Términos y condiciones automáticos, armados con la configuración (sin probabilidades) */
export function terminosAuto(r: Pick<RuletaPublica, "esperaHoras" | "soloUnaVez" | "diasPremio" | "compraMinima">) {
  const h = r.esperaHoras || 24, d = r.diasPremio || 1;
  const espera = r.soloUnaVez ? "Puedes participar una sola vez." : `Puedes girar una vez cada ${h >= 48 && h % 24 === 0 ? `${h / 24} días` : `${h} horas`}.`;
  return [
    `Juego promocional gratuito: no tienes que comprar nada para girar. ${espera}`,
    "Solo se permite un giro por persona, por dispositivo y por conexión a internet (IP). Si varias personas comparten la misma red, puede que solo una pueda participar.",
    "El resultado lo decide nuestro sistema al azar. No todas las casillas tienen la misma probabilidad de salir.",
    `El premio dura ${d} día${d > 1 ? "s" : ""} desde que lo ganas y queda guardado en este navegador o celular: si borras los datos del navegador o cambias de celular, se pierde.`,
    "Los descuentos (% o $) aplican a un solo par o producto, el que tú elijas en tu bolsa. El descuento en pesos nunca supera el precio de ese par.",
    "El domicilio gratis aplica al pedido donde uses el premio, dentro de nuestras zonas de entrega.",
    ...(r.compraMinima ? [`Para usar el premio, tu pedido debe ser de mínimo ${pesos(r.compraMinima)}.`] : []),
    "Cada premio se usa una sola vez, en un solo pedido. No es acumulable con otros premios de la ruleta, no se cambia por dinero y no es transferible.",
    "Si ganas un premio nuevo, reemplaza al que tenías sin usar.",
    "El pedido queda sujeto a disponibilidad de tallas y stock.",
    "Podemos modificar, pausar o terminar el juego en cualquier momento. Un premio obtenido por fallas técnicas o uso indebido (por ejemplo, intentar girar varias veces cambiando de red o de navegador) puede anularse.",
  ];
}

/** La ruleta solo gira si está prendida, tiene 2+ casillas y algún peso > 0 */
export const ruletaLista = (c: ConfigRuleta) => c.activa && c.premios.length >= 2 && c.premios.some((p) => p.peso > 0);

export function ruletaPublica(c?: ConfigRuleta): RuletaPublica {
  const r = limpiarRuleta(c || RULETA_DEFAULT);
  return { activa: ruletaLista(r), titulo: r.titulo, casillas: r.premios.map((p) => ({ texto: p.texto, color: p.color })), compraMinima: r.compraMinima,
    esperaHoras: r.esperaHoras, soloUnaVez: r.soloUnaVez, diasPremio: r.diasPremio, terminos: r.terminos || "" };
}

/**
 * Cuánto se descuenta: el premio vale por UN SOLO par o producto, el más barato de la bolsa
 * (precioUnidad = precio de ese par). Domicilio gratis no descuenta dinero.
 */
export function descuentoPremio(p: { tipo: TipoPremio; valor: number }, precioUnidad: number) {
  const base = Math.max(0, precioUnidad || 0);
  if (p.tipo === "pct") return Math.min(base, Math.round((base * p.valor) / 100));
  if (p.tipo === "monto") return Math.min(base, p.valor);
  return 0;
}
/** Precio del par más barato de la bolsa (a ese se le aplica el premio) */
export const precioMasBarato = (lineas: { precio: number; qty: number }[]) => {
  const m = lineas.filter((l) => l.qty > 0 && l.precio > 0).reduce((a, l) => Math.min(a, l.precio), Infinity);
  return Number.isFinite(m) ? m : 0;
};
