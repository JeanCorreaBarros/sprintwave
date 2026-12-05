// Temporadas / festividades de la tienda: el dueño elige una (Navidad, Halloween…) y qué animaciones mostrar.

/**
 * caida:   cosas que caen (nieve, corazones, confeti…)
 * luces:   guirnalda de bombillitos que titilan arriba
 * vuelo:   algo que cruza la pantalla cada rato (Santa en su trineo, una bruja…)
 * fuegos:  fuegos artificiales
 * esquinas: adornos en las esquinas (telarañas, moños…)
 * cinta:   franja de anuncio arriba con tu mensaje
 * colores: cambia los colores de la tienda a los de la festividad
 */
export type TipoEfecto = "caida" | "luces" | "vuelo" | "fuegos" | "esquinas" | "cinta" | "colores";
export type Efecto = {
  id: string;
  tipo: TipoEfecto;
  nombre: string;
  icono: string;
  /** caida/vuelo/esquinas: emojis; "nieve" dibuja copos */
  cosas?: string[];
  /** luces y fuegos: colores; colores: [principal, fondo] */
  paleta?: string[];
};
export type Festividad = { id: string; nombre: string; icono: string; cuando: string; mensaje: string; efectos: Efecto[] };

export const FESTIVIDADES: Festividad[] = [
  { id: "navidad", nombre: "Navidad", icono: "🎄", cuando: "Diciembre", mensaje: "🎄 ¡Feliz Navidad! Regala tenis esta temporada 🎁", efectos: [
    { id: "nieve", tipo: "caida", nombre: "Cae nieve", icono: "❄️", cosas: ["nieve"] },
    { id: "luces", tipo: "luces", nombre: "Lucecitas arriba", icono: "💡", paleta: ["#ff3b3b", "#ffd93b", "#3bff6e", "#3bb0ff", "#ff7af0"] },
    { id: "santa", tipo: "vuelo", nombre: "Santa pasa en su trineo", icono: "🎅", cosas: ["🦌", "🦌", "🛷", "🎅"] },
    { id: "regalos", tipo: "caida", nombre: "Caen regalos y estrellas", icono: "🎁", cosas: ["🎁", "⭐", "🍬", "🔔"] },
    { id: "adornos", tipo: "esquinas", nombre: "Adornos en las esquinas", icono: "🎀", cosas: ["🎄", "🎀"] },
    { id: "cinta", tipo: "cinta", nombre: "Cinta con mensaje", icono: "📣" },
    { id: "colores", tipo: "colores", nombre: "Colores navideños", icono: "🎨", paleta: ["#b3121f", "#f6f1ea"] },
  ] },
  { id: "anio", nombre: "Año Nuevo", icono: "🎆", cuando: "31 dic – enero", mensaje: "🥂 ¡Feliz Año Nuevo! Estrena tenis este año ✨", efectos: [
    { id: "fuegos", tipo: "fuegos", nombre: "Fuegos artificiales", icono: "🎆", paleta: ["#ffd700", "#ff4d6d", "#4dd2ff", "#b46bff", "#ffffff"] },
    { id: "confeti", tipo: "caida", nombre: "Cae confeti", icono: "🎊", cosas: ["confeti"] },
    { id: "brindis", tipo: "vuelo", nombre: "Pasa un brindis", icono: "🥂", cosas: ["🍾", "🥂", "✨"] },
    { id: "luces", tipo: "luces", nombre: "Luces doradas", icono: "💡", paleta: ["#ffd700", "#fff3b0", "#ffb700"] },
    { id: "cinta", tipo: "cinta", nombre: "Cinta con mensaje", icono: "📣" },
    { id: "colores", tipo: "colores", nombre: "Negro y dorado", icono: "🎨", paleta: ["#1a1a1a", "#f7f1df"] },
  ] },
  { id: "carnaval", nombre: "Carnaval de Barranquilla", icono: "🎭", cuando: "Febrero", mensaje: "🎭 ¡Quien lo vive es quien lo goza! Tenis para el Carnaval 💃", efectos: [
    { id: "serpentinas", tipo: "caida", nombre: "Caen confeti y serpentinas", icono: "🎊", cosas: ["confeti"] },
    { id: "mascaras", tipo: "caida", nombre: "Caen máscaras y flores", icono: "🎭", cosas: ["🎭", "🌺", "💃", "🥁"] },
    { id: "comparsa", tipo: "vuelo", nombre: "Pasa la comparsa", icono: "💃", cosas: ["🥁", "💃", "🎭", "🕺"] },
    { id: "luces", tipo: "luces", nombre: "Luces de colores", icono: "💡", paleta: ["#ffd400", "#e4002b", "#00a651", "#0072ce"] },
    { id: "cinta", tipo: "cinta", nombre: "Cinta con mensaje", icono: "📣" },
    { id: "colores", tipo: "colores", nombre: "Colores de carnaval", icono: "🎨", paleta: ["#c8102e", "#fff8e1"] },
  ] },
  { id: "amor", nombre: "Amor y Amistad", icono: "💘", cuando: "Septiembre", mensaje: "💘 Amor y Amistad: sorprende con unos tenis 💝", efectos: [
    { id: "corazones", tipo: "caida", nombre: "Caen corazones", icono: "💕", cosas: ["❤️", "💕", "💖", "💗"] },
    { id: "cupido", tipo: "vuelo", nombre: "Pasa Cupido", icono: "💘", cosas: ["💘", "👼"] },
    { id: "esquinas", tipo: "esquinas", nombre: "Corazones en las esquinas", icono: "💝", cosas: ["💝", "🌹"] },
    { id: "luces", tipo: "luces", nombre: "Luces rosadas", icono: "💡", paleta: ["#ff4d8d", "#ffb3cf", "#ff1f5a"] },
    { id: "cinta", tipo: "cinta", nombre: "Cinta con mensaje", icono: "📣" },
    { id: "colores", tipo: "colores", nombre: "Rojo y rosa", icono: "🎨", paleta: ["#c2185b", "#fdf0f4"] },
  ] },
  { id: "madre", nombre: "Día de la Madre", icono: "🌷", cuando: "Mayo", mensaje: "🌷 Feliz Día, Mamá: el regalo perfecto está aquí 💐", efectos: [
    { id: "petalos", tipo: "caida", nombre: "Caen flores", icono: "🌸", cosas: ["🌸", "🌷", "🌺", "💐"] },
    { id: "mariposas", tipo: "vuelo", nombre: "Pasan mariposas", icono: "🦋", cosas: ["🦋", "🦋", "🌸"] },
    { id: "esquinas", tipo: "esquinas", nombre: "Ramos en las esquinas", icono: "💐", cosas: ["💐", "🌷"] },
    { id: "cinta", tipo: "cinta", nombre: "Cinta con mensaje", icono: "📣" },
    { id: "colores", tipo: "colores", nombre: "Tonos rosados", icono: "🎨", paleta: ["#ad1457", "#fbf0f3"] },
  ] },
  { id: "padre", nombre: "Día del Padre", icono: "👔", cuando: "Junio", mensaje: "👔 Feliz Día, Papá: estrena con estilo 👟", efectos: [
    { id: "cosas", tipo: "caida", nombre: "Caen corbatas y trofeos", icono: "👔", cosas: ["👔", "🏆", "⚽", "💙"] },
    { id: "vuelo", tipo: "vuelo", nombre: "Pasa un balón", icono: "⚽", cosas: ["⚽"] },
    { id: "cinta", tipo: "cinta", nombre: "Cinta con mensaje", icono: "📣" },
    { id: "colores", tipo: "colores", nombre: "Azul marino", icono: "🎨", paleta: ["#0d2c54", "#eef2f7"] },
  ] },
  { id: "colombia", nombre: "Fiestas patrias", icono: "💛", cuando: "20 de julio / 7 de agosto", mensaje: "💛💙❤️ ¡Feliz día, Colombia!", efectos: [
    { id: "confeti", tipo: "caida", nombre: "Confeti amarillo, azul y rojo", icono: "🎊", cosas: ["confeti-co"] },
    { id: "luces", tipo: "luces", nombre: "Luces tricolor", icono: "💡", paleta: ["#fcd116", "#003893", "#ce1126"] },
    { id: "fuegos", tipo: "fuegos", nombre: "Fuegos artificiales", icono: "🎆", paleta: ["#fcd116", "#3d7bff", "#ce1126"] },
    { id: "cinta", tipo: "cinta", nombre: "Cinta con mensaje", icono: "📣" },
  ] },
  { id: "halloween", nombre: "Halloween", icono: "🎃", cuando: "Octubre", mensaje: "🎃 Truco o tenis: promos de miedo este Halloween 👻", efectos: [
    { id: "murcielagos", tipo: "caida", nombre: "Murciélagos y calabazas", icono: "🦇", cosas: ["🦇", "🎃", "👻", "🍬"] },
    { id: "bruja", tipo: "vuelo", nombre: "Pasa una bruja en escoba", icono: "🧙", cosas: ["🦇", "🧹", "🧙‍♀️"] },
    { id: "fantasma", tipo: "vuelo", nombre: "Pasa un fantasma", icono: "👻", cosas: ["👻"] },
    { id: "telaranas", tipo: "esquinas", nombre: "Telarañas en las esquinas", icono: "🕸️", cosas: ["🕸️", "🕷️"] },
    { id: "luces", tipo: "luces", nombre: "Luces naranja y morado", icono: "💡", paleta: ["#ff7a00", "#a64dff", "#7dff4d"] },
    { id: "cinta", tipo: "cinta", nombre: "Cinta con mensaje", icono: "📣" },
    { id: "colores", tipo: "colores", nombre: "Naranja y negro", icono: "🎨", paleta: ["#e0590b", "#f7efe6"] },
  ] },
  { id: "black", nombre: "Black Friday", icono: "🖤", cuando: "Noviembre", mensaje: "🖤 BLACK FRIDAY: los mejores precios del año 🔥", efectos: [
    { id: "etiquetas", tipo: "caida", nombre: "Caen etiquetas y fuego", icono: "🏷️", cosas: ["🏷️", "🔥", "💸", "⚡"] },
    { id: "vuelo", tipo: "vuelo", nombre: "Pasa un cohete de ofertas", icono: "🚀", cosas: ["🔥", "🚀"] },
    { id: "luces", tipo: "luces", nombre: "Luces neón", icono: "💡", paleta: ["#ff2d55", "#ffd60a", "#ffffff"] },
    { id: "cinta", tipo: "cinta", nombre: "Cinta con mensaje", icono: "📣" },
    { id: "colores", tipo: "colores", nombre: "Negro total", icono: "🎨", paleta: ["#000000", "#f1f1f1"] },
  ] },
];

export type Intensidad = "suave" | "normal" | "mucha";
export type Temporada = {
  activa: string;          // id de la festividad ("" = ninguna)
  efectos: string[];       // ids de los efectos encendidos
  mensaje: string;         // texto de la cinta
  intensidad: Intensidad;
  hasta: string;           // YYYY-MM-DD: se apaga sola después de ese día ("" = hasta que la apagues)
};
export const TEMPORADA_DEFAULT: Temporada = { activa: "", efectos: [], mensaje: "", intensidad: "normal", hasta: "" };

export const festividad = (id: string) => FESTIVIDADES.find((f) => f.id === id);
/** Efectos recomendados al elegir una festividad (todos menos los colores) */
export const efectosIniciales = (f: Festividad) => f.efectos.filter((e) => e.tipo !== "colores").map((e) => e.id);

/** ¿Está activa hoy? (respeta la fecha "hasta", hora Colombia) */
export function temporadaVigente(t?: Temporada | null) {
  if (!t?.activa) return null;
  const f = festividad(t.activa);
  if (!f) return null;
  if (t.hasta) {
    const hoy = new Date().toLocaleDateString("en-CA", { timeZone: "America/Bogota" });
    if (hoy > t.hasta) return null;
  }
  return { f, efectos: f.efectos.filter((e) => t.efectos.includes(e.id)), t };
}

export function limpiarTemporada(v: unknown): Temporada {
  const r = (v && typeof v === "object" ? v : {}) as Partial<Temporada>;
  const f = festividad(String(r.activa || ""));
  return {
    activa: f ? f.id : "",
    efectos: f && Array.isArray(r.efectos) ? r.efectos.filter((e) => f.efectos.some((x) => x.id === e)) : [],
    mensaje: typeof r.mensaje === "string" ? r.mensaje.replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 120) : "",
    intensidad: r.intensidad === "suave" || r.intensidad === "mucha" ? r.intensidad : "normal",
    hasta: typeof r.hasta === "string" && /^\d{4}-\d{2}-\d{2}$/.test(r.hasta) ? r.hasta : "",
  };
}
