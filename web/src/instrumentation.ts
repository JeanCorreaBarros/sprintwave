// Se ejecuta una vez al arrancar el servidor: deja corriendo el re-escaneo automático del catálogo
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { iniciarAutoEscaneo } = await import("./lib/autoScan");
  iniciarAutoEscaneo();
}
