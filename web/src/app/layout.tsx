import type { Metadata, Viewport } from "next";
import { Archivo, Inter } from "next/font/google";
import "./globals.css";
import { ajustesPublicos, getAjustes } from "@/lib/store";
import { descripcionSeo, palabrasSeo, tituloSeo } from "@/lib/seo";
import { urlSitio } from "@/lib/sitio";

const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin"], weight: ["500", "700", "800", "900"] });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export async function generateMetadata(): Promise<Metadata> {
  const a = ajustesPublicos(await getAjustes());
  const titulo = tituloSeo(a), desc = descripcionSeo(a);
  return {
    metadataBase: new URL(await urlSitio()),
    title: { default: titulo, template: `%s · ${a.nombre}` },
    description: desc,
    keywords: palabrasSeo(a),
    applicationName: a.nombre,
    // pestaña del navegador: WS negro con letras blancas (tienda y panel)
    icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }, { url: "/favicon.ico", sizes: "16x16 32x32 48x48" }], apple: a.logo || "/icon-192.png" },
    openGraph: { type: "website", locale: "es_CO", siteName: a.nombre, title: titulo, description: desc, ...(a.logo ? { images: [{ url: a.logo }] } : {}) },
    twitter: { card: "summary_large_image", title: titulo, description: desc },
    robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large" } },
    ...(a.seo?.google ? { verification: { google: a.seo.google } } : {}),
    other: { "geo.region": "CO", ...(a.seo?.ciudades?.[0] ? { "geo.placename": a.seo.ciudades[0] } : {}) },
  };
}

// "only light": la tienda siempre se ve con sus colores, aunque el celular o el navegador estén en modo oscuro
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#f3f0ea", colorScheme: "only light" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${archivo.variable} ${inter.variable} antialiased`}>
      <body className="min-h-dvh font-sans">{children}</body>
    </html>
  );
}
