# Política de seguridad de contenido (CSP)

El sitio envía una Content-Security-Policy obligatoria. Los tokens de sesión viven en `localStorage`, así que la política es la defensa principal contra un script inyectado (XSS).

## Dónde vive

- `src/shared/config/content-security-policy.ts`: funciones puras (`resolveCspMode`, `isCspEnabled`, `createNonce`, `getImageHosts`, `buildContentSecurityPolicy`). Sin alias `@/` porque `next.config.ts` lo importa por ruta relativa.
- `src/proxy.ts`: genera un nonce por petición, arma la política y la pone en la petición (para que Next lea el nonce) y en la respuesta. Corre junto al middleware de next-intl.
- `src/app/[locale]/layout.tsx` lee el nonce (`x-nonce`) solo si la CSP está activa y se lo pasa a `ThemeBootstrap`.
- `src/app/api/csp-report/route.ts`: recibe los reportes de violación.
- `next.config.ts` conserva X-Frame-Options, X-Content-Type-Options, Referrer-Policy y Permissions-Policy; ya no define la CSP.

## Política y por qué cada origen

| Directiva | Valor | Motivo |
| --- | --- | --- |
| `default-src` | `'self'` | Base cerrada. |
| `script-src` | `'self' 'nonce-…' 'strict-dynamic'` + `sdk.mercadopago.com`, `*.mercadopago.com`, `*.mlstatic.com` (+ `'unsafe-eval'` solo en desarrollo) | El nonce autoriza los scripts del propio Next; `strict-dynamic` propaga la confianza a los chunks que ellos cargan; el SDK de Mercado Pago (Brick) se carga desde su CDN. |
| `style-src` | `'self' 'unsafe-inline'` | Hay atributos `style=""` renderizados en servidor (barras de progreso, anchos de vista previa); un nonce de estilos invalidaría `unsafe-inline` y rompería el diseño. El riesgo de inyección de CSS es mucho menor que el de scripts. |
| `img-src` | `'self' data: blob:` + hosts de `IMAGE_HOSTS` + `*.mercadopago.com`, `*.mlstatic.com` | Imágenes de la carta (Supabase), vistas previas y logos del Brick. |
| `font-src` | `'self' data:` | `next/font` autoaloja las fuentes. |
| `connect-src` | `'self'` + `*.mercadopago.com/.cl`, `*.mercadolibre.com/.cl`, `*.mlstatic.com` (+ `ws: wss:` en desarrollo) | El Brick llama a Mercado Pago; en Chile puede usar dominios `.cl`. La API del backend pasa por el proxy del mismo origen. |
| `frame-src` | mismos dominios de Mercado Pago | Iframes del Brick y desafío 3-D Secure. |
| `form-action` | `'self' https://*.transbank.cl` | El pago Webpay envía un formulario POST a Transbank. |
| `frame-ancestors` | `'none'` | Nadie puede incrustar el sitio. |
| `base-uri`, `worker-src`, `manifest-src` | `'self'` | Cierra vectores sin uso (el service worker y el manifiesto son del mismo origen). |
| `object-src` | `'self' blob:` | Permite que el visor de PDF de Chrome muestre la boleta en el popup `blob:`; con `'none'` podía quedar bloqueado y no se puede probar en Chromium sin interfaz. Endurecer a `'none'` solo si se comprueba en Chrome de escritorio que el PDF se ve igual. |
| `report-uri` | `/api/csp-report` | Hace visibles los bloqueos en producción. |

No se incluye `upgrade-insecure-requests`: la app Android en desarrollo carga `http://10.0.2.2:3000` y `localhost`, y la directiva forzaría https.

## Modo y reversa: `CSP_MODE`

| Valor | Efecto |
| --- | --- |
| vacío o inválido | `enforce` en producción, `report-only` en desarrollo |
| `enforce` | Cabecera `Content-Security-Policy` (bloquea) |
| `report-only` | Cabecera `Content-Security-Policy-Report-Only` (solo avisa) |
| `off` | Sin cabecera; las páginas vuelven a prerenderizarse (estáticas). Solo fuera de producción: con `NODE_ENV=production` se ignora y cae a `enforce` (ver `r8-endurecimiento-de-seguridad-ui.md`) |

Si algo fallara en producción (por ejemplo el pago con tarjeta): Vercel > Settings > Environment Variables > `CSP_MODE=report-only` > Redeploy, o Instant Rollback del despliegue anterior. Desde la ronda 8, `CSP_MODE=off` ya no apaga la CSP en producción (se trata como `enforce`); `report-only` sigue siendo la reversa permitida. Fuera de producción, `CSP_MODE=off` debe estar presente en el build para que las páginas vuelvan a ser estáticas, porque el layout solo lee `headers()` cuando la CSP está activa.

## Por qué todas las páginas son dinámicas con la CSP activa

Next solo aplica el nonce al renderizar en servidor a partir de la cabecera de la petición; una página estática se genera en el build, sin petición. Con la CSP activa (incluido `report-only`) el layout raíz lee `headers()` y todas las rutas `/[locale]/**` pasan a render dinámico. Los recursos de `/_next/static` siguen en CDN. Como casi todas las pantallas son cascarones cliente, el costo se mide más abajo.

## Degradado conocido

`src/app/global-error.tsx` se prerenderiza sin nonce. Si el layout raíz falla en servidor, el aviso de error se ve pero el botón Reintentar no funciona hasta recargar (Inicio es un enlace normal). El script de tema de esa pantalla tampoco corre.

## Endpoint de reportes

`POST /api/csp-report` (ruta del UI, no del backend) responde siempre 204 y solo escribe `console.warn("[csp-violation]", …)`:

- No lee cuerpos con `content-length` mayor a 10000 bytes y corta el texto a 2000 caracteres.
- Quita query y hash de `documentUri`, `blockedUri` y `sourceFile` (las URLs del QR llevan tokens).
- Descarta sin registrar los reportes cuyo `blockedUri` o `sourceFile` empiezan por `chrome-extension:`, `moz-extension:`, `safari-extension:`, `safari-web-extension:` o `webkit-masked-url:`, porque las extensiones siempre violan `script-src` y agotarían el tope.
- Tope de 30 registros por minuto por instancia (contador en memoria).

Cómo leerlos: en Vercel > Logs, buscar `[csp-violation]`. `blockedUri` indica el origen exacto que falta; se agrega solo ese origen a la directiva en `content-security-policy.ts`. En previews de Vercel, Vercel Live (`vercel.live`) puede reportar violaciones: no afecta producción.

## Humo de verificación

Con `next build --webpack` en el worktree y `next start -p 3101`:

1. `curl -sI http://localhost:3101/es/ingresar`: en `enforce` hay `content-security-policy` con `'nonce-…'` y `'strict-dynamic'` y no hay `report-only`; el nonce cambia en cada petición y aparece en el HTML (`<script nonce="…">`).
2. Recorrido con Playwright de las rutas públicas, de administración y de personal, en es y en, claro y oscuro, escuchando `securitypolicyviolation`: cero violaciones en `report-only` y luego en `enforce`.
3. Pruebas negativas en `enforce`: se intercepta la respuesta de una página para inyectarle un `<script>` en línea, un `onerror` y un enlace `javascript:`; ninguno se ejecuta y el navegador emite `script-src-elem` y `script-src-attr`. Una imagen, un `fetch` y un formulario hacia un origen ajeno se bloquean (`img-src`, `connect-src`, `form-action`). Playwright evalúa el código desde el protocolo del navegador, que no está sujeto a la política: `eval` y `createElement("script")` dentro de `page.evaluate` no sirven como prueba negativa.
4. Reporte: `curl -X POST /api/csp-report` devuelve 204 y el log no contiene la query.

## Pendientes manuales antes de producción

- Abrir en Chrome de escritorio el PDF de una boleta (popup `blob:`) y confirmar que se ve; la política ya usa `object-src 'self' blob:` por precaución. No se puede probar en Chromium headless.
- Pago real con tarjeta de prueba de Mercado Pago que pida 3-D Secure en QA: confirmar que el desafío carga y que no aparece `[csp-violation]`. Retorno real de Webpay: igual.

## Mediciones

Humo del 2026-12-05 con build webpack en el puerto 3101: 87 combinaciones de ruta, idioma y tema (anónimo, administración, plataforma, mesero y cocina), en `report-only` y en `enforce`, con cero eventos `securitypolicyviolation` y cero reportes. El SDK de Mercado Pago carga y el service worker se registra. Cabeceras: `enforce` solo `content-security-policy`, `report-only` solo `content-security-policy-report-only`, `off` ninguna y un valor inválido se comporta como `enforce`. El nonce cambia en cada petición, todos los `<script>` en línea del HTML lo llevan y `/sw.js` y `/offline.html` salen sin CSP.

Medianas de 6 cargas (ms) con la CSP activa (páginas dinámicas) frente a un build con `CSP_MODE=off` (páginas estáticas, equivalente al comportamiento anterior):

| Medida | Estático (`off`) | Dinámico (`enforce`) |
| --- | --- | --- |
| TTFB landing `/es` | 11 | 22 |
| TTFB `/es/qr` | 7 | 13 |
| TTFB `/es/staff` | 8 | 19 |
| FCP landing | 100 | 124 |
| Navegación cliente `/staff` a `/staff/caja` | 45 | 61 |

El costo es de unos 10 ms de servidor por carga completa; los recursos de `/_next/static` siguen cacheados en el CDN.
