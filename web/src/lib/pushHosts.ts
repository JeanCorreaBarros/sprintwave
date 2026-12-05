/**
 * Solo se aceptan suscripciones de los servicios de notificaciones reales de los navegadores.
 * Así nadie puede hacer que el servidor envíe peticiones a direcciones internas (SSRF).
 */
const HOSTS = [/^fcm\.googleapis\.com$/, /^android\.googleapis\.com$/, /^updates\.push\.services\.mozilla\.com$/, /^[\w-]+\.push\.services\.mozilla\.com$/,
  /^[\w-]+\.notify\.windows\.com$/, /^web\.push\.apple\.com$/, /^[\w-]+\.push\.apple\.com$/];
export function pushValido(endpoint: string) {
  if (typeof endpoint !== "string" || endpoint.length > 1000) return false;
  try {
    const u = new URL(endpoint);
    return u.protocol === "https:" && !u.port && HOSTS.some((h) => h.test(u.hostname));
  } catch { return false; }
}
