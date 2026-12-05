# Seguridad de la tienda — lista de revisión paso a paso

Revisión hecha el 5 de diciembre de 2026. Cada punto dice **qué se revisó**, **cómo se probó** y **qué hacer tú**.

---

## A. Lo que debes revisar TÚ en el servidor (una vez)

1. **Contraseña del master fuerte** (`ADMIN_PASSWORD` en `.env`): mínimo 14 caracteres, mezcla de letras, números y símbolos. No la reutilices en otro lado.
2. **`AUTH_SECRET` propio** en `.env`: una cadena larga y aleatoria (por ejemplo 48 caracteres). Firma las sesiones del panel.
   - Si alguna vez sospechas que te robaron la sesión (o perdiste un celular con el panel abierto), **cambia `AUTH_SECRET` y reinicia**: todas las sesiones se cierran al instante.
3. **HTTPS obligatorio**: pon la tienda detrás de Cloudflare, Caddy o nginx con certificado. Sin HTTPS, la cookie del panel viaja sin cifrar.
4. **No expongas el puerto 4321 a internet**: que solo el proxy (Cloudflare / nginx / Caddy) llegue a él. Así los límites anti-bots usan la IP real del visitante.
   - nginx: `proxy_set_header X-Real-IP $remote_addr;`
   - Cloudflare: ya envía `CF-Connecting-IP` (se usa automáticamente).
5. **El archivo `.env` y la carpeta `data/` nunca van a GitHub** (ya están ignorados). Revisa de vez en cuando con `git status` que no aparezcan.
6. **Copias de seguridad de `data/`** (pedidos, clientes, ajustes, fotos): una copia automática diaria fuera del servidor. Es lo único que no se puede recuperar desde GitHub.
7. **Usuarios del panel**: dale a cada encargado su propio usuario, solo con sus catálogos. Desactiva el usuario el día que deje de trabajar contigo (pierde el acceso al instante).
8. **Llave de OpenAI**: ponle un límite de gasto mensual en la página de OpenAI.
9. **Actualizaciones**: cada mes, `npm audit` y actualizar dependencias (hoy: 0 vulnerabilidades conocidas).

---

## B. Ataques revisados y probados

| # | Ataque | Qué pasaba | Estado ahora | Cómo se probó |
|---|--------|-----------|--------------|---------------|
| 1 | **Entrar al panel sin clave** | Todas las rutas del panel piden sesión | ✅ Protegido | 6 rutas del panel sin sesión → 401; cookie falsificada → 401 |
| 2 | **Adivinar la contraseña (fuerza bruta)** | El límite por IP se saltaba inventando la IP en una cabecera | ✅ Corregido: 8 fallos por IP, 20 por usuario y 100 en total cada 15 min | 25 intentos con IPs inventadas → bloqueado en el intento 21 |
| 3 | **Encargado viendo lo que no le toca** | Cada ruta revisa sus catálogos | ✅ Protegido | Revisión de las 30 rutas: todas tienen su candado |
| 4 | **CSRF** (otra página haciendo cambios en tu panel mientras estás conectado) | Cookie `SameSite=Lax` | ✅ Reforzado: además se rechaza todo cambio que no venga de tu propio sitio | POST desde otro origen → 403 |
| 5 | **Clickjacking** (meter tu panel dentro de otra página) | Sin protección | ✅ Corregido: `X-Frame-Options` + `frame-ancestors` | Cabeceras verificadas |
| 6 | **Ver el proveedor, costos, el 15 % o tu llave de OpenAI** | — | ✅ No sale nada | Revisión del HTML de inicio, producto, ropa, ciudad, políticas y sitemap: 0 coincidencias |
| 7 | **Leer archivos privados** (`ajustes.json`, pedidos) por la ruta de fotos | Lista blanca de rutas | ✅ Protegido | `/media/../ajustes.json` y variantes → 404 |
| 8 | **Pedido con precios falsos o cantidades negativas** | El servidor recalcula precio y stock | ✅ Protegido | Pedido manipulado → rechazado |
| 9 | **Bot llenando pedidos falsos** | Límite por IP saltable | ✅ Corregido: 10 por persona y 60 en total cada 10 min | 12 seguidos → 429 desde el 11 |
| 10 | **Inundar el contador “En vivo”** con visitantes falsos | Sin límite (memoria y avisos) | ✅ Corregido: 40 por minuto por IP y tope de 3000 activos | 50 seguidos → 10 bloqueados |
| 11 | **Spam en el chat del pedido** | 20 por hora por pedido | ✅ Reforzado: además 30 cada 10 min por IP | — |
| 12 | **SSRF** (hacer que tu servidor llame a direcciones internas usando las notificaciones) | Aceptaba cualquier dirección https | ✅ Corregido: solo Google, Mozilla, Microsoft y Apple | — |
| 13 | **Subir un archivo gigante** como comprobante | Se leía todo a memoria | ✅ Corregido: se rechaza antes de leer si pasa de 4 MB | — |
| 14 | **XSS** (código en nombres de productos o datos del cliente) | React escapa todo; los datos para Google se escapan | ✅ Protegido | Pedido con `<script>` en el nombre → rechazado |
| 15 | **SVG con código** (logo) abierto directo | Se servía sin restricciones | ✅ Corregido: el SVG se sirve “en caja” (sandbox, sin scripts) | — |
| 16 | **Enumerar comprobantes** `/pedido/XXXXXXXX` | Código aleatorio de 8 caracteres (más de 1 billón de opciones) y Google no los indexa | ✅ Aceptable | Pedido inexistente → 404 |

---

## C. Varios clientes comprando al mismo tiempo

| Prueba | Resultado |
|--------|-----------|
| **20 pedidos exactamente al mismo tiempo** | ✅ Los 20 se crearon, cada uno con su número único, y los 20 clientes quedaron en la base |
| **15 mensajes de chat al mismo pedido a la vez** | ✅ Antes se podían perder mensajes (cada uno pisaba al otro). Ahora se guardan uno a la vez: 15 de 15 |
| **Apagón a mitad de un guardado** | ✅ Antes podía quedar un archivo a medias. Ahora todo se escribe primero a un temporal y se reemplaza de un golpe |
| **Tú guardando ajustes mientras llega un pedido** | ✅ Los ajustes y la campanita se guardan en fila, sin pisarse |

**Ojo con el stock:** si dos clientes piden la **última** unidad de una talla al mismo tiempo, los dos pedidos entran. Esto es normal en tu modelo, porque el stock es del proveedor y tú confirmas por WhatsApp antes de cobrar. Si la tienda tuviera stock propio, habría que reservarlo al crear el pedido.

---

## D. Riesgos que quedan (bajos) y cómo manejarlos

- **Cerrar sesión no invalida la cookie en el servidor** (dura 30 días). Si pierdes un dispositivo, cambia `AUTH_SECRET`.
- **El enlace del comprobante muestra nombre, celular y dirección** a quien tenga el enlace exacto. Compártelo solo con el cliente.
- **Si el puerto 4321 queda abierto a internet sin proxy**, un atacante puede inventar su IP. Los topes por usuario y totales lo siguen frenando, pero cierra el puerto (punto A4).

---

## E. Revisión rápida cada mes (5 minutos)

1. Entra a **Usuarios** y desactiva a quien ya no trabaje contigo.
2. Revisa en **Pedidos** que no haya pedidos raros en masa.
3. Revisa que la copia de seguridad de `data/` se esté haciendo.
4. Corre `npm audit` en la carpeta `web`.
5. Prueba entrar al panel con una clave mala 9 veces: debe bloquearte.
