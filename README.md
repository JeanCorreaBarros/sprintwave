# sprintwave

Catálogo de tenis mobile-first con pedidos por WhatsApp y panel de administración.

**Stack:** Next.js 16 (App Router) · React 19 · Tailwind CSS 4 · motion · zustand · Docker

## Qué incluye

**Catálogo (clientes)**
- Diseño mobile-first con animaciones (el producto "vuela" a la bolsa).
- Tallas disponibles con equivalencia en centímetros y guía "¿cuál es mi talla?".
- Bolsa de pedido → genera un **comprobante profesional (imagen + página)** y lo envía por WhatsApp.
- Compartir productos e imágenes promocionales para estados de WhatsApp e Instagram.

**Panel `/admin`** (usuario + contraseña)
- Escaneo/actualización automática de productos, tallas, stock y precios desde la tienda proveedora.
- Precios: reglas por precio, rango o marca, ajuste por producto y control de descuentos de la tienda.
- **Pedidos:** historial, estados y ganancia estimada. Importa el comprobante, link, número, PDF o captura (con IA) y calcula el margen.
- **Calculadora de pedido:** margen real con descuentos, mayorista y envío.
- **En vivo:** cuántas personas ven el catálogo ahora, desde qué ciudad, dispositivo y qué producto miran.
- Estudio de promos con IA (OpenAI) y datos del negocio/logo.

> Privacidad: el cliente nunca ve el proveedor, costos ni márgenes. La carpeta `data/` y el `.env` no se suben al repositorio.

## Arrancar con Docker

```bash
cp .env.example .env      # y llena los valores
docker compose up -d --build
```

- Catálogo: http://localhost:4321
- Panel: http://localhost:4321/admin → escanea el link de tu tienda la primera vez.

## Desarrollo

```bash
cd web
npm install
npm run dev
```
