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
  /** solo en catálogos manuales (ropa, gorras…) */
  categoria?: string;
  /** para el filtro Mujer / Hombre / Unisex */
  genero?: Genero;
  /** producto 1.1 (subido desde capturas del proveedor) */
  uno1?: boolean;
  /** el cliente no paga domicilio en este producto */
  domicilioGratis?: boolean;
  /** cuándo se agregó (fecha ISO): sale primero en "Lo más nuevo" */
  nuevo?: string;
};
export type Genero = "mujer" | "hombre" | "unisex";

/** Solo servidor / panel: incluye el link del proveedor */
/** De qué tienda proveedora viene: t1 = la primera (Jumpseller), t2 = la segunda */
export type Fuente = "t1" | "t2";
export const FUENTES: Fuente[] = ["t1", "t2"];
export type ProductoPrivado = Producto & { url: string; fuente?: Fuente };

export type Beneficio = { icono: string; titulo: string; texto: string };

export type AjustesPublicos = {
  /** solo para afiches: dominio de la tienda que se muestra en vez del WhatsApp (ej. mitienda.com) */
  dominio?: string;
  nombre: string;
  eslogan: string;
  heroTitulo: string;
  whatsapp: string;
  whatsappVisible: string;
  instagram: string;
  /** Facebook, TikTok, YouTube… (Instagram va en su campo de siempre) */
  redes: import("./redes").Redes;
  logo: string;
  /** alto del logo en la barra de la tienda, en px */
  logoTam?: number;
  politicas?: import("./politicas").Politicas;
  /** cuánto stock ve el cliente por talla */
  mostrarStock?: import("./stockVisible").ModoStock;
  /** domicilio gratis desde N pares/artículos (0 = apagado) */
  envioGratisDesde?: number;
  colorPrincipal: string;
  colorFondo: string;
  ocultos: string[];
  beneficios: Beneficio[];
  tablaTallas: [string, number][];
  portada: Portada;
  guiaTalla: GuiaTalla;
  mascota: import("./mascota").Mascota;
  seo: import("./seo").Seo;
  /** festividad (Navidad, Halloween…) y sus animaciones */
  temporada?: import("./temporada").Temporada;
  /** ruleta de premios: solo textos y colores (los pesos nunca salen del servidor) */
  ruletaPublica?: import("./ruleta").RuletaPublica;
};

/** Ayuda para elegir la talla: animación, banner en el inicio y alerta antes de enviar el pedido */
export type GuiaTalla = {
  pasos: string[];        // los pasos que se animan (hoja, talón, marca, medir)
  banner: boolean;        // banner "¿Cuál es tu talla?" en el inicio
  bannerTitulo: string;
  bannerTexto: string;
  alerta: boolean;        // preguntar "¿Seguro de tu talla?" antes de enviar el pedido
  alertaTexto: string;
};

export type Ajustes = AjustesPublicos & ConfigPrecios & {
  /** mensajes para copiar y enviar al cliente en cada pedido (privado: solo el panel) */
  mensajesPedido?: import("./mensajesPedido").PlantillaMensaje[];
  /** valor del domicilio por zona (privado: solo el panel) */
  domicilios?: import("./domicilios").ConfigDomicilios;
  urlTienda: string;
  /** segunda tienda proveedora (Shopify o Jumpseller) */
  urlTienda2?: string;
  ultimoEscaneo2?: ResumenEscaneo | null;
  /** false = los productos de esa tienda no se muestran en el catálogo */
  fuente1Activa?: boolean;
  fuente2Activa?: boolean;
  /** % de descuento mayorista que te da la tienda 2 (la 1 usa descuentoMayorista) */
  descuentoMayorista2?: number;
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
  /** filtro 1.1 en la tienda (false = no se muestran los productos 1.1) */
  uno1Activo?: boolean;
  /** género elegido a mano por producto (si no, se calcula solo) */
  generos: Record<string, Genero>;
  /** ruleta de premios (privado: incluye los pesos de cada premio) */
  ruleta?: import("./ruleta").ConfigRuleta;
};

export type ResumenEscaneo = { total: number; conStock: number; enPromo: number; fotosBorradas: number; fecha: string };

export type EstadoEscaneo = {
  /** qué tienda se está escaneando */
  fuente?: Fuente;
  corriendo: boolean;
  log: string[];
  etapa: string;
  hecho: number;
  total: number;
  resultado: ResumenEscaneo | null;
  error: string | null;
};

// ---------- Catálogos (Tenis + los que crees: ropa, gorras…) ----------
export type EstiloCatalogo = "moda" | "urbano" | "minimal";
export type Catalogo = {
  id: string;              // "tenis", "ropa", "gorras"… (va en el link: /c/ropa)
  nombre: string;          // "Ropa"
  tipo: "tenis" | "manual"; // tenis = el que se escanea; manual = productos que suben a mano
  activo: boolean;         // apagado = no se ve en la tienda
  orden: number;
  icono: string;           // emoji
  whatsapp: string;        // vacío = el WhatsApp general de la tienda
  whatsappVisible: string;
  titulo: string;          // título grande de la portada del catálogo
  eslogan: string;
  categorias: string[];    // Sacos, Camisas, Gorras…
  tallas: string[];        // tallas que se ofrecen: S, M, L, XL / Única
  estilo: EstiloCatalogo;
  color: string;           // color principal de ese catálogo (vacío = el de la tienda)
  logo?: string;           // logo propio del catálogo (facturas). Vacío = el de la tienda
};
/** Lo que el navegador del cliente sabe de cada catálogo */
export type CatalogoPublico = Pick<Catalogo, "id" | "nombre" | "tipo" | "icono" | "titulo" | "eslogan" | "categorias" | "tallas" | "estilo" | "color">;

export type ProductoManual = {
  id: string;
  nombre: string;
  marca: string;
  categoria: string;
  descripcion: string;
  precio: number;
  precioAntes: number | null;
  tallas: { talla: string; stock: number }[];
  imagenes: string[];      // /media/cat/<catalogo>/xxx.webp
  genero?: Genero;
  activo: boolean;
  creado: string;
  actualizado: string;
  autor: string;
};
