import "server-only";
import { ESTILOS } from "./estilos";

export function buildPrompt(estilo: string, extra: string, formato: string) {
  const base = ESTILOS[estilo]?.prompt || ESTILOS.estudio.prompt;
  const space = formato === "square"
    ? "Leave some empty space at the top and bottom for text."
    : "Leave the top 15% and the bottom 35% of the image relatively clean for text overlays.";
  return [
    "Create a professional social-media advertising photo of the sneaker shown in the input image.",
    "Keep the sneaker EXACTLY as it is: same model, shape, colors, materials, logos and details. Do not redesign it. Remove hands or people holding it.",
    `Scene: ${base}.`,
    extra ? `Additional direction: ${extra}.` : "",
    "The sneaker must be the hero, large, centered, sharp and photorealistic.",
    space,
    "Absolutely no text, letters, numbers, logos added or watermarks.",
  ].filter(Boolean).join(" ");
}

export async function openaiError(r: Response) {
  try {
    const j = await r.json();
    const m = j?.error?.message || JSON.stringify(j);
    if (r.status === 401) return "La llave de OpenAI no es válida.";
    if (r.status === 429) return "OpenAI: límite de uso o saldo agotado. " + m;
    return `OpenAI (${r.status}): ${m}`;
  } catch {
    return `OpenAI respondió ${r.status}`;
  }
}
