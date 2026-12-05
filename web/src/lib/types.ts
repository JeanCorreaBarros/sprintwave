import type { Portada } from "./portada";
import type { ConfigPrecios } from "./pricing";

export type Talla = { talla: string; stock: number; precio: number; precioAntes: number | null };

export type Producto = {
  id: string;
  nombre: string;
  marca: string;
  modelo: string;
  descripcion: string;
  precio: number;
  precioAntes: number | null;
  tallas: Talla[];
  disponible: boolean;
  imagenes: string[]; // rutas públicas: /media/img/xxx.webp
};

/** Solo servidor / panel: incluye el link del proveedor */
export type ProductoPrivado = Producto & { url: string };

export type Beneficio = { icono: string; titulo: string; texto: string };

export type AjustesPublicos = {
  nombre: string;
  eslogan: string;
  heroTitulo: string;
  whatsapp: string;
  whatsappVisible: string;
  instagram: string;
  logo: string;
  colorPrincipal: string;
  colorFondo: string;
  ocultos: string[];
  beneficios: Beneficio[];
  tablaTallas: [string, number][];
  portada: Portada;
};

export type Ajustes = AjustesPublicos & ConfigPrecios & {
  urlTienda: string;
  descuentoMayorista: number;
  minimoMayorista: number;
  costoEnvio: number;
  cobroEnvio: number;
  openaiKey: string;
  openaiModeloImagen: string;
  openaiModeloTexto: string;
  ultimoEscaneo?: ResumenEscaneo | null;
  /** horas entre escaneos automáticos (0 = apagado) */
  autoEscaneo: number;
};

export type ResumenEscaneo = { total: number; conStock: number; enPromo: number; fotosBorradas: number; fecha: string };

export type EstadoEscaneo = {
  corriendo: boolean;
  log: string[];
  etapa: string;
  hecho: number;
  total: number;
  resultado: ResumenEscaneo | null;
  error: string | null;
};
