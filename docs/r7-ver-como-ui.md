# R7: Ver como (sesión de soporte) en la UI

El equipo de Sazono puede abrir una vista de solo lectura de un restaurante para ayudar a su dueño. La vista usa la misma interfaz que ve el restaurante, vive solo en una pestaña nueva, dura 30 minutos, queda registrada con el motivo y el dueño del restaurante puede verla. Este documento describe el flujo, dónde se guarda cada cosa, las tres capas que impiden escribir y cómo hacer que un botón nuevo respete la vista.

El contrato del backend (rutas, códigos de error, forma de `/auth/me`) está en `docs/59-roles-de-plataforma.md` del repositorio del backend. Aquí solo se resume lo que la UI usa.

## Flujo

1. En `/admin/restaurants/[restaurantId]` (cuentas `OWNER` y `SUPPORT`) el botón **Ver como este restaurante** abre un diálogo. El diálogo explica que es de solo lectura, que dura 30 minutos y que queda registrado, y pide un motivo de 10 a 500 caracteres (contador en vivo, el texto se recorta antes de validar).
2. Al enviar, la UI llama `POST /platform/support-sessions` con `{restaurantId, reason}` y recibe `{sessionId, accessToken, expiresAt, restaurant, operatorFirstName}`. El token dura 30 minutos, no trae token de refresco y no se renueva nunca.
3. **Traspaso a la pestaña nueva.** La pestaña de plataforma escribe el traspaso en `localStorage` bajo `sazono-view-as-handoff:<sessionId>` y abre `/{locale}/admin?viewAs=<sessionId>` con `window.open` justo al recibir la respuesta. Si el navegador bloquea la ventana, el diálogo cambia a «La vista está lista» con el botón **Abrir la vista del restaurante**, que sí es un clic directo. Si la persona cancela ahí, la UI borra el traspaso y cierra la sesión en el servidor (`POST /platform/support-sessions/:id/end`).
4. **La pestaña nueva arranca en modo Ver como** (ver «Dónde se guarda»), pide `GET /auth/me` con el token de soporte y recibe un perfil `STAFF` sintético del restaurante (`ADMIN` en todas las sucursales, `isRestaurantOwner`) más el campo aditivo `viewAs`. Con eso toda la interfaz del restaurante (menú, `RoleGate`, sucursales) funciona sin tocar rutas.
5. Un aviso fijo en el encabezado dice «Viendo [restaurante] como Soporte Sazono · solo lectura · vence en mm:ss» y ofrece **Salir de la vista**.
6. **Salir**: `POST /support-sessions/current/end` con el token de soporte (única escritura permitida), se vacía la sesión de la pestaña, se intenta `window.close()` y, si el navegador no la cierra, queda la pantalla «La vista terminó».
7. **Vencimiento**: a la hora de `expiresAt` la pestaña pasa sola a «La vista terminó» (restaurante, cuántos minutos duró y un botón para cerrar la pestaña). Nunca intenta renovar ni deja una pantalla a medias.

## Dónde se guarda

| Qué | Dónde | Quién lo toca |
| --- | --- | --- |
| Traspaso `{sessionId, accessToken, expiresAt, restaurant, operatorFirstName}` | `localStorage` `sazono-view-as-handoff:<sessionId>` | Lo escribe la pestaña de plataforma. La pestaña nueva lo **lee y lo borra una sola vez**. Un traspaso vencido o con otro `sessionId` se descarta. Los traspasos viejos se limpian al escribir uno nuevo. |
| Sesión de la pestaña (`accessToken`, sin `refreshToken`) | `sessionStorage` `sazono-view-as-session`, con el mismo formato de `zustand persist` | La pestaña Ver como, a través del mismo `useAdminSessionStore`. |
| Marca de «esta pestaña es Ver como» y datos para la pantalla final | `sessionStorage` `sazono-view-as-meta` (`sessionId`, `restaurant`, `operatorFirstName`, `expiresAt`, `startedAt`, `endedAt`, `endReason`) | `src/shared/lib/view-as.ts`. |
| Sesión de plataforma | `localStorage` `sazono-admin-session` | **Nadie desde la pestaña Ver como.** Queda intacta. |

Reglas que salen de ese diseño:

- `sessionStorage` es por pestaña, así que la sesión de soporte no se filtra a otras pestañas ni sobrevive al cerrarla. Una recarga de la pestaña sigue en modo Ver como porque la marca está en `sessionStorage`.
- El arranque ocurre **antes de que el store de sesión se hidrate**: `resolveSessionStorage()` (en `features/admin-session/model/secure-storage.ts`) llama primero a `consumeViewAsHandoff()` (`shared/lib/view-as-handoff.ts`), que consume el traspaso, escribe la sesión, marca la pestaña y quita `?viewAs=` de la URL, y luego pregunta `isViewAsTab()`. Desde ahí la pestaña solo usa el store Ver como. Después de terminar, la pestaña **nunca** cae a la sesión de plataforma de `localStorage`.
- El listener del evento `storage` de la sesión no se registra en una pestaña Ver como, y en la pestaña de plataforma ignora las claves `sazono-view-as-*` (solo reacciona a `sazono-admin-session`). Por eso abrir, usar o terminar una vista no expulsa al administrador de plataforma de sus otras pestañas.
- Si el enlace llega sin traspaso (vencido, ya consumido, copiado) la pestaña se comporta como una pestaña normal y solo quita el parámetro.
- Se apagan en una pestaña Ver como: `usePushRegistration` (registro FCM), `PrintClientRunner` (bucle de impresión), `rememberRestaurantSlug`, la sucursal activa pasa a `sessionStorage` en vez de `localStorage`, `useAppUpdateGate` no consulta la versión, el descarte del `SetupChecklist` no escribe y el estado de ayuda por usuario no se guarda en `localStorage`. El lanzador de ayuda sigue funcionando. Las preferencias locales por sucursal que no cambian datos del servidor (última carta abierta, impresora de recibos, vistas guardadas locales) siguen escribiéndose en `localStorage` del navegador de soporte porque son inocuas.

## Solo lectura: tres capas

El backend impone lo mismo con la reclamación `imp` del token: cualquier petición que no sea `GET` o `HEAD` responde `IMPERSONATION_READ_ONLY` y las lecturas sensibles (exportaciones, facturación, etc.) responden `IMPERSONATION_FORBIDDEN`. La UI lo repite para no mostrar botones que fallan:

1. **Transporte** (`shared/api/http-client.ts`, `sendRequest`): en una pestaña Ver como, cualquier método distinto de `GET` lanza `ApiError` 403 con código `IMPERSONATION_READ_ONLY` **sin tocar la red**. La única excepción es `POST /support-sessions/current/end`. Cubre todos los `apiRequest`, también los que no pasan por `useMutation`.
2. **React Query** (`app/providers/create-query-client.ts`, `MutationCache.onMutate`): lanza el mismo error antes de que corra la `mutationFn` ni el `onMutate` optimista de la mutación. El error 403 de este guard no dispara el refresco de `/auth/me`.
3. **Interfaz** (`useViewAsLock()` en `shared/lib/use-view-as-lock.ts`):
   - `ConfirmDialog` deshabilita el botón de confirmar y muestra «Estás en la vista de soporte, que es de solo lectura». `ConfirmButton` queda deshabilitado con ese texto como `title`.
   - Los botones principales de las mayores superficies de escritura: alta de equipo, sucursales, cuentas de pago (Mercado Pago y Transbank), formularios de la carta (menús, categorías, platos, modificadores, estaciones), impresión (dispositivos, impresoras), terminales de tarjeta, mesas y zonas, descuentos, reembolsos, proveedor de facturación, avisos al equipo y el dispositivo de impresión. Cambiar contraseña o PIN muestra un aviso, y **Cerrar sesión** pasa a ser **Salir de la vista**.
   - Los botones de **exportar o descargar** (reportes, Z diario, jerarquía, consolidado, transferencia de la carta, PDF de documentos tributarios) quedan deshabilitados con «La vista de soporte no puede exportar ni descargar datos».
   - Un `IMPERSONATION_FORBIDDEN` en cualquier consulta muestra un aviso discreto («Este dato no está disponible en la vista de soporte»), no una pantalla rota.

`SUPPORT_SESSION_ENDED` (token de una sesión terminada o vencida) se trata como fin de la vista: el observador de sesión (`use-session-expiry-watcher.ts`) lo detecta en cualquier consulta o mutación y lleva a la pantalla final. También lo hace un 401 normal, porque sin token de refresco `startRefresh` termina en `expireStoredSession`, que en una pestaña Ver como marca la vista como terminada en vez de mostrar el aviso de sesión vencida. El mismo observador programa un temporizador exacto a `expiresAt` (el refresco proactivo de 60 s se desactiva en esta pestaña para no cortar la vista un minuto antes).

## Cómo hacer que un botón nuevo respete la vista

- Un botón que **confirma algo destructivo**: usa `ConfirmDialog` o `ConfirmButton`. Ya respetan la vista.
- Un botón que **guarda o crea** (`type="submit"` o que llama `mutate`):

  ```tsx
  const viewAsLock = useViewAsLock();

  <Button type="submit" title={viewAsLock.title} disabled={isPending || viewAsLock.locked}>
  ```

- Un botón que **exporta o descarga**: igual, pero con `title={viewAsLock.exportTitle}`.
- No hace falta nada más para impedir la escritura: las capas 1 y 2 ya la bloquean. El botón deshabilitado es solo cortesía.
- Si una operación **de lectura** se implementa como `POST` (por ejemplo un cálculo previo), la capa de transporte la bloqueará igual que el backend. Hazla con `GET` o ajústala en el backend.
- Un efecto de fondo que **escribe fuera de la API** (almacenamiento local compartido, registro de dispositivos, bucles de sondeo con credenciales propias): protégelo con `isViewAsTab()` de `shared/lib/view-as.ts`.
- Un `useTranslations` nuevo en un componente del encabezado cuesta bytes en todas las rutas de admin y staff. El aviso y la pantalla final viven en `ViewAs.banner` y `ViewAs.gate` (declarados en `layout/admin` y `layout/staff`) y se cargan de forma diferida (`lazy-view-as.ts`); el diálogo vive en `ViewAs.dialog` y solo viaja en `/admin/restaurants/[restaurantId]`.

## Piezas

| Pieza | Archivo |
| --- | --- |
| Modo, traspaso, marca de pestaña, fin de la vista | `src/shared/lib/view-as.ts` (sin React, importable desde el cliente HTTP) |
| Consumo del traspaso al arrancar y limpieza de `?viewAs=` | `src/shared/lib/view-as-handoff.ts` |
| Hooks `useViewAsMeta` y `useViewAsLock` | `src/shared/lib/use-view-as.ts` y `src/shared/lib/use-view-as-lock.ts` |
| Cliente de las rutas de sesiones de soporte | `src/shared/api/support-sessions-api.ts` |
| Escritura del traspaso y apertura de la pestaña | `src/features/view-as/model/handoff.ts` |
| Salir de la vista | `src/features/view-as/model/exit-view-as.ts` |
| Botón y diálogo de motivo | `src/features/view-as/ui/view-as-button.tsx` |
| Pantalla «La vista terminó» | `src/features/view-as/ui/view-as-end-gate.tsx` |
| Aviso del encabezado | `src/widgets/admin-shell/ui/view-as-banner.tsx` |
| Carga diferida de aviso y pantalla final | `src/widgets/admin-shell/ui/lazy-view-as.ts` |
| Guard de transporte | `src/shared/api/http-client.ts` (`viewAsReadOnlyError`) |
| Guard de mutaciones | `src/app/providers/create-query-client.ts` |
| Pruebas | `*.test.ts` junto a cada pieza y `e2e/view-as.spec.ts` |

## Límites conocidos

- El botón **Ver como** no se muestra en la app nativa (Capacitor): `window.open` no abre una pestaña con el mismo `localStorage`, y la sesión de soporte quedaría abierta en el servidor sin nadie que la use (cuenta para el tope de 3). Se usa desde un navegador.
- Mientras llega `GET /auth/me` la pestaña Ver como muestra la pantalla de carga (el traspaso no trae perfil). Si esa primera petición falla por red, la pestaña cae a la pantalla de ingreso, pero no puede iniciar sesión: toda escritura, también `POST /auth/login`, la bloquea la capa de transporte.
- El aviso, **Salir de la vista** y el botón de salida del encabezado salen de `user.viewAs` y, si el perfil no lo trae, de la marca de la pestaña (`viewAsInfoFromMeta`). La marca manda: la misma que activa los bloqueos.
- La pantalla «La vista terminó» mueve el foco al título al aparecer, para que un lector de pantalla anuncie el fin cuando la vista vence sola.
- Si se cierra o recarga la pestaña de plataforma con el diálogo en «La vista está lista» (ventana bloqueada), el traspaso queda en `localStorage` hasta que vence (máx. 30 min) o hasta el próximo traspaso, que limpia los vencidos. La sesión del servidor vence sola.
- Al salir, un sondeo en vuelo puede recibir `SUPPORT_SESSION_ENDED` antes que la respuesta de `current/end` y la pantalla final dirá «venció o fue cerrada desde Sazono» en vez de «saliste». Solo cambia el texto.
- La confirmación de `window.open` depende del navegador: Safari y los bloqueadores de ventanas emergentes pueden exigir el botón de respaldo. Es una decisión de diseño, no un fallo.
- `window.close()` solo cierra pestañas abiertas por script. Si la persona abrió la vista por el botón de respaldo o pegó el enlace, queda la pantalla final con el texto de cierre manual.
- Un `title` no se ve en pantallas táctiles. En un dispositivo táctil el motivo del botón deshabilitado se ve en el aviso del encabezado («solo lectura»).
- El tiempo de la cuenta regresiva sale de `expiresAt` del navegador. Si el reloj del equipo de soporte está desfasado, el servidor decide (el token vence igual y la UI pasa a la pantalla final al primer 401).
