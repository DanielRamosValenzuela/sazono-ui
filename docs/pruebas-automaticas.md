# Pruebas automáticas de la UI

La UI tiene dos suites. Ninguna necesita el backend, la base de datos ni cuentas reales.

## Pruebas unitarias (Vitest)

- Comando: `npm test` (o `npm run test:watch` mientras desarrollas). Tarda unos segundos.
- Cubren lógica pura: formato de dinero, totales y reglas del carrito, propinas, RUT, cliente HTTP (errores, timeouts, renovación de sesión), mensajes de error de la API, renovación de sesión, memoria de la última cuenta del QR y paridad de textos es/en (mismas claves, sin textos vacíos y mismos argumentos ICU).
- Viven junto al código como `archivo.test.ts`. Usan entorno `node`; `src/test/setup.ts` simula `localStorage`, `sessionStorage`, `window` y sus eventos en memoria. No hay pruebas de componentes React ni de código que use `document`.

## Pruebas de recorrido (Playwright)

- Comando: `npm run build` y luego `npm run test:e2e`; o todo junto con `npm run test:e2e:build`.
- Levantan `next start` en el puerto 3100 (`E2E_PORT` lo cambia) con `API_BASE_URL` apuntando a un puerto cerrado, así que ninguna prueba puede tocar un backend real aunque exista un `.env`. Todo lo que el navegador pide a `/api/backend/*` lo responde `page.route` desde `e2e/support/backend.ts`.
- No compilan: si falta `.next/BUILD_ID` fallan con un mensaje claro. Reutilizan la compilación que ya sirve el puerto 3000, sin tocarla.
- Recorridos: portada es/en y 404, búsqueda de restaurante y login (correcto, credenciales malas, restaurante inexistente), pedido del comensal por QR (feliz, carta cambiada, QR desconocido, sin código) y salón del personal (mesas, vacío, error, sin sesión, cocina redirigida).
- Con un servidor ya levantado (por ejemplo el 3000): `E2E_BASE_URL=http://localhost:3000 npm run test:e2e`. No compila ni levanta nada.
- Aviso: `npm run build` reemplaza la carpeta `.next`; si hay un `next start` corriendo desde ella, deténlo antes de compilar.
- Primera vez en una máquina: `npx playwright install chromium`. Playwright está fijado en la versión exacta que usa la revisión de Chromium instalada.

## Reglas

- Sin comentarios de ningún tipo (ESLint los rechaza en `src/**`, `e2e/**` y los `*.config.*`).
- Las pruebas no usan datos ni cuentas de QA. Los datos son sintéticos y están en `e2e/support/fixtures.ts`, tipados con los tipos reales de `src/shared/types`: si un tipo gana un campo obligatorio, `tsc` y `next build` fallan hasta actualizar la fixture.
- Una llamada de escritura (POST, PATCH, PUT, DELETE) sin simular hace fallar la prueba; una lectura sin simular responde 404 `E2E_NOT_MOCKED`.
- Si cambias un texto de la interfaz y una prueba falla, actualiza el literal de la prueba: es lo esperado, no un error de la prueba. Se prefieren roles, `aria-label` y `href` a textos.
- Para agregar un recorrido: copia el patrón de `e2e/staff-floor.spec.ts` y simula solo las rutas que la pantalla pide.

## Qué no cubren

- El proxy `/api/backend` real, los pagos (Mercado Pago, Transbank), caja, cocina, menú, impresión, el panel de administración y la app Android.
- Integración continua: no existe; ambos comandos están listos para enchufarse a una.
