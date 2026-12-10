# R8: Endurecimiento de seguridad en la UI

Tras la auditoría, el dueño pidió un paquete de endurecimiento antes de abrir con dinero real (febrero de 2027). Este documento resume lo que cambió en la UI (`sazono-ui`), por qué y cómo se probó. El backend y la app Android tienen su propia parte, en sus repositorios.

## 1. El proxy ya no deja salir de `/api/v1`

La ruta `src/app/api/backend/[...path]/route.ts` arma la dirección del backend con los tramos de la URL. Antes los pegaba tal cual, así que un tramo como `..%2fdocs` (que Next decodifica a `../docs`) hacía que la petición terminara en `/docs` u otra ruta del mismo servidor.

Ahora cada tramo pasa por `resolveProxyPath` (`src/shared/lib/backend-proxy.ts`). Se responde **400** con `{ "code": "INVALID_PROXY_PATH" }` y no se llama al backend si algún tramo:

- está vacío, es `.` o es `..`;
- contiene `/`, `\`, `?`, `#` o un carácter de control;
- lo anterior aparece al decodificarlo otra vez (hasta 3 veces), por ejemplo `%2e%2e`, `%2f`, `%5c`, `%252f`.

Los tramos válidos se vuelven a codificar con `encodeURIComponent` al armar la dirección. Next ya los entrega decodificados una vez, así que el backend recibe exactamente el texto original (un espacio sale como `%20`, una `é` como `%C3%A9`). Los ids, los tokens, las rutas anidadas y la query string (`?status=OPEN&page=2`) siguen funcionando igual; la query no se toca.

## 2. Respuestas del proxy más estrictas

| Qué | Antes | Ahora |
| --- | --- | --- |
| `Cache-Control` | Se reenviaba el del backend | Siempre `private, no-store`. Única excepción: el menú público del QR (`GET qr/tables/<token>/menu`, sin `Authorization`), que conserva `public, s-maxage=30, stale-while-revalidate=60` |
| `X-Content-Type-Options` | No | `nosniff` |
| `Content-Security-Policy` | No | `default-src 'none'; frame-ancestors 'none'; sandbox` |
| Tipos peligrosos | Se reenviaban | `text/html`, `text/xml`, `application/xml` y cualquier `*+xml` (incluye `image/svg+xml` y `application/xhtml+xml`) se reemplazan por un **502** con `{ "code": "UPSTREAM_INVALID_RESPONSE" }`; el cuerpo del backend se descarta |
| Errores propios del proxy (400, 502, 504) | Sin cabeceras | Llevan `no-store`, `nosniff` y la misma CSP |

Se sigue reenviando `content-type`, `retry-after` y `etag`.

Revisado antes de cambiar nada:

- El backend ya manda `private, no-store` en todas sus respuestas y la UI no usa `ETag` ni `304` en ningún lado, así que forzar `no-store` no cambia el comportamiento. Lo único público y cacheable es el menú del QR, que el proxy ya trataba aparte.
- Las descargas que usa la UI son CSV, JSON (exportar la carta) y PDF (boletas). Ninguna es HTML ni SVG. Las imágenes del catálogo viven en Supabase y no pasan por el proxy.
- **Excepción para PDF.** El comprobante PDF del comensal (`/qr/tables/.../tax-documents/<id>/pdf`) se abre navegando directo a esa dirección, y el visor de PDF de Chrome puede negarse a mostrar un documento con la directiva `sandbox` (y no hay garantía con `default-src 'none'`). Por eso, cuando el tipo es `application/pdf`, la CSP es solo `frame-ancestors 'none'` (más `nosniff` y `no-store`). Un PDF no ejecuta scripts del sitio, así que no pierde protección. No se pudo probar en un navegador real desde aquí: conviene abrir un comprobante PDF del QR en Chrome después del despliegue.
- Si el servidor de Render (o su borde) devuelve una página HTML de error, el usuario ahora ve el 502 JSON del proxy en vez de HTML crudo.

## 3. Aviso si falta `BACKEND_PROXY_SECRET`

Sin ese secreto el proxy no manda la IP real del cliente al backend, y los límites por IP (intentos de login, PIN, pedidos QR) quedan en un cupo compartido entre todos los visitantes. En producción, en la primera petición que pasa por el proxy, se escribe **un solo** `console.error` que lo explica. No hace fallar el arranque ni la petición. El patrón `src/instrumentation.ts` no existe en el proyecto, por eso el aviso vive en el proxy (`warnMissingProxySecret`). En Vercel aparece en los logs de la función `/api/backend`.

## 4. `API_BASE_URL` y `CSP_MODE`

- **`API_BASE_URL`** (`src/shared/config/server-env.ts`, `assertSafeApiBaseUrl`): en producción debe ser `https`. Fuera de producción también se acepta `http`, pero solo para `localhost`, `127.0.0.1` y `10.0.2.2` (el emulador de Android). Cualquier otro valor, o una dirección que no se pueda leer, lanza un error en la primera petición (no al arrancar), igual que cuando falta. El mensaje nunca incluye el valor, por si trae credenciales.
- **`CSP_MODE=off`** (`src/shared/config/content-security-policy.ts`): con `NODE_ENV=production` se ignora y la CSP queda en `enforce`. Fuera de producción `off` sigue funcionando. `report-only` se respeta en todos los entornos (es la reversa si algo falla).
- Efecto en pruebas e2e: `playwright.config.ts` levanta `next start` (producción) con `API_BASE_URL` apuntando a un puerto cerrado. Pasó de `http://127.0.0.1:1/api/v1` a `https://127.0.0.1:1/api/v1` para seguir cumpliendo la regla; el puerto sigue cerrado y nada llega a un backend real.
- `.env.example` documenta ambas reglas.

## 5. Conectar Mercado Pago: el enlace se valida

En `payments-panel.tsx`, el botón «Continuar a Mercado Pago» navegaba a `authorizationUrl` tal como llegaba del backend. Ahora `safeMercadoPagoUrl` (`src/shared/lib/mercado-pago-url.ts`) exige:

- `https`, sin usuario ni contraseña y sin puerto;
- un host que sea `mercadopago.com`, `mercadopago.cl`, `mercadolibre.com` o `mercadolibre.cl`, o un subdominio de ellos (`auth.mercadopago.cl`). Hosts parecidos (`evilmercadopago.com`, `mercadopago.com.evil.com`) no pasan.

Si no cumple, no se navega: se cierra el diálogo y sale un aviso (`AdminPayments.connectUrlInvalid`, es y en). Si cumple, se navega al `href` normalizado.

Los demás flujos de pago no cambian. La CSP ya limitaba `form-action` a `*.transbank.cl` y los marcos a los dominios de Mercado Pago.

## 6. Enlaces `mailto:` y `tel:` con datos del usuario

`mailtoUrl` (`src/widgets/platform-dashboard/lib/lead-contact.ts`) antes devolvía `mailto:` + lo que viniera, así que un correo como `ana@x.com?cc=otro@y.com` agregaba parámetros. Ahora solo arma el enlace si el texto tiene la forma `parte@dominio.tld` (letras, números, `.`, `_`, `+`, `-`, hasta 254 caracteres), y codifica las partes. Si no cumple devuelve `null`: la pantalla muestra el correo como texto, sin enlace.

Cambios en las pantallas:

- `leads-list.tsx` (tarjetas y filas): usa `mailtoUrl` y `telUrl` en vez de armar `mailto:${...}` y `tel:${...}` a mano. `telUrl` deja solo dígitos y `+`.
- `lead-detail-dialog.tsx`: el correo y el botón «Correo» solo se enlazan si `mailtoUrl` devuelve algo.
- `restaurant-member-card.tsx`: igual para el correo del miembro.

Los enlaces con el correo de contacto público (`NEXT_PUBLIC_CONTACT_EMAIL`, `NEXT_PUBLIC_SUPPORT_CONTACT`) vienen de la configuración del despliegue, no de datos de usuarios, y no se tocaron.

## 7. El último pedido recordado en el QR caduca

`src/widgets/qr-experience/lib/last-bill.ts` guardaba en `localStorage` (`sazono-qr-last-bill:<token>`) el id de la última cuenta de la mesa, sin límite de tiempo. Ahora guarda `{ billId, savedAt }` y al leer:

- si pasaron más de **24 horas**, devuelve `null` y borra la clave;
- los valores viejos (texto plano sin marca de tiempo) se tratan como vencidos y se borran, así que se limpian solos en la primera lectura (no se migran);
- también se descartan los valores dañados o con fecha en el futuro.

## 8. Reembolsos del cajero: campo vacío ya no es «sin límite»

Decisión del dueño, ya aplicada en el backend: para un cajero (no administrador), `cashierRefundLimit` vacío ya **no** significa sin límite, sino que **cada reembolso pide el PIN de un administrador**. Un número es el tope diario sin PIN: hasta ese monto acumulado en el día reembolsa solo; sobre él pide el PIN. El backend trata «vacío» y `0` igual (tope 0).

Qué se ajustó en la UI:

- **Ajustes de sucursal** (`branches-panel.tsx`, textos `AdminBranch.refundLimit*`): la casilla pasó de «Limitar los reembolsos diarios de cada cajero» a «Permitir reembolsos del cajero sin PIN hasta un tope diario». El campo es «Tope diario sin PIN por cajero (CLP)». Sin la casilla se lee «Sin tope definido: cada reembolso del cajero pide el PIN de un administrador.» Desapareció el texto que decía que el cajero podía reembolsar sin aprobación.
- **Confirmación al guardar** («Confirmar cambios de sucursal»): ahora solo avisa cuando el tope **sube** o pasa de «sin tope» a un número (`isRefundLimitLoosened`, `src/shared/lib/refund-limit.ts`). Antes avisaba al revés: pasar de un número a vacío contaba como «aflojar». El valor vacío se muestra como «sin tope (siempre pide PIN)» (`ConfirmActions.admin.branch-save-risky.refundNone`).
- **Pantalla de reembolso** (`refund-dialog.tsx`, namespace `Refunds`): si el tope que informa el backend es 0, el aviso dice «En esta sucursal cada reembolso de un cajero necesita el PIN de un administrador» (`dailyLimitAlways` y `approvalAlwaysDescription`) en vez de «tu tope diario es $0…».
- **Ayuda** (es y en): `admin-payments.ts` (quién puede reembolsar y cómo configurar el tope), `cashier.ts` (cuándo se pide PIN y la pantalla de reembolso) y `admin-setup.ts` (qué aprueba el PIN de un administrador).

La UI no cambia lo que se envía al backend: casilla apagada manda `cashierRefundLimit: null`; encendida manda el número.

## Pruebas

| Archivo | Cubre |
| --- | --- |
| `src/shared/lib/backend-proxy.test.ts` | Rutas de ataque y legítimas, tipos bloqueados, cabeceras, excepción PDF, aviso único del secreto |
| `src/shared/lib/backend-proxy-route.test.ts` | La ruta completa con `fetch` simulado: 400 sin llamar al backend, query string, `no-store`, menú público, CSV, PDF, imágenes, 502 por HTML/SVG, 304, errores propios, aviso del secreto |
| `src/shared/config/server-env.test.ts` | `API_BASE_URL` en producción y desarrollo |
| `src/shared/config/content-security-policy.test.ts` | `off` en producción y fuera de él, `report-only` |
| `src/shared/lib/mercado-pago-url.test.ts` | Hosts permitidos, parecidos, esquemas, credenciales, puerto |
| `src/widgets/platform-dashboard/lib/lead-contact.test.ts` | `mailtoUrl` con parámetros ocultos y valores que no son correos |
| `src/widgets/qr-experience/lib/last-bill.test.ts` | Marca de tiempo, 24 horas, valores viejos y dañados |
| `src/shared/lib/refund-limit.test.ts` | Cuándo un cambio de tope «afloja» |

## Pendiente o fuera de alcance

- Probar en un navegador real el PDF del comprobante del QR y el flujo de conectar Mercado Pago (aquí solo hay pruebas unitarias).
- Definir `BACKEND_PROXY_SECRET` en Vercel y el mismo valor en el backend: el aviso solo lo hace visible.
- Si algún día el backend necesitara servir HTML, SVG o XML por el proxy, habrá que revisar `isBlockedContentType`.
