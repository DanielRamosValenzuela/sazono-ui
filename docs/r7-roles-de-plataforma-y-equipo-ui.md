# R7: roles de plataforma y equipo de plataforma (UI)

Interfaz de los dos roles del panel de Sazono (`OWNER` y `SUPPORT`) y de la página `/admin/platform-team`. El modelo, el JWT y los permisos del servidor están en `sazono-backend-monolith/docs/59-roles-de-plataforma.md`. «Ver como» (sesiones de soporte dentro de un restaurante) tiene su propia pieza en `src/features/view-as`; aquí solo está lo que comparten: los códigos de error y la tabla de sesiones recientes.

## Roles

| Rol | Qué ve y hace |
| --- | --- |
| `OWNER` (propietario) | Todo: resumen, restaurantes (editar, activar, desactivar, cupo de sucursales, registrar), leads, facturación, ajustes, estado del sistema y el equipo de plataforma. |
| `SUPPORT` (soporte) | Solo consulta, pensada para atender al cliente: resumen sin las tarjetas de comisión propia de Sazono, restaurantes (solo lectura, con el equipo, sus bloqueos de acceso, el estado operativo, los cambios hechos desde la plataforma y la comisión de los últimos períodos), leads (solo los ve; no cambia el estado), ajustes (solo lectura, con su historial) y estado del sistema. Puede usar «Ver como». No ve facturación ni el equipo de plataforma. |

`useAdminSession()` expone `isPlatformOwner` e `isPlatformSupport`, derivados de `user.platformRole` con `resolvePlatformRole` (`src/shared/lib/platform-role.ts`). Un `platform_admin` sin `platformRole` cuenta como `OWNER`: los tokens anteriores a la migración no traen el claim y el servidor los trata igual. Un perfil de restaurante nunca es ninguno de los dos.

El servidor es quien manda: un `SUPPORT` que llame a una escritura recibe `403 PLATFORM_OWNER_REQUIRED`. La UI solo evita ofrecer lo que va a fallar.

Decisión del dueño (2026-12-09): lo que soporte ve de dinero y contacto (correos del equipo, RUT, comisión, ventas dentro de «Ver como») **no se oculta**, porque el propósito del rol es atender al cliente. Soporte no cambia el estado de un lead y no tiene ninguna escritura nueva. El contrato del servidor está en `sazono-backend-monolith/docs/59-roles-de-plataforma.md` (sección «Lecturas de soporte»).

## Navegación y accesos

- `widgets/admin-shell/lib/platform-nav.ts` define el menú del `platform_admin` (`PLATFORM_NAV`, con `ownerOnly`) y `platformNavFor(isOwner)`. `admin-shell.tsx` solo le pone el ícono a cada entrada.
- Propietario: Resumen, Restaurantes, Leads, Facturación, Ajustes, Estado del sistema y Equipo de plataforma. Soporte: Resumen, Restaurantes, Leads, Ajustes (solo lectura) y Estado del sistema. `navSettings` ya no es `ownerOnly`.
- `RoleGate` acepta un valor nuevo, `allow="platformOwner"` (`resolve-role-gate.ts`). Se aplica a `/admin/billing` y `/admin/platform-team`. `/admin/settings` pasó a `allow="platform"`: soporte la ve en solo lectura. Un soporte que abre una ruta solo de propietario va a `/admin` (el mismo `redirectPlatform` de los accesos de plataforma a rutas de restaurante). Las rutas compartidas siguen con `allow="platform"`.
- La etiqueta del rol en el menú sale de `Shared.roles.PLATFORM_ADMIN` o `PLATFORM_SUPPORT`.

## Pantallas para soporte

- **Resumen** (`platform-overview.tsx`): oculta las tarjetas «Cuota del último mes» y «Estados de cuenta pendientes» (vienen del módulo de facturación). Deja la de leads nuevos. El servidor tampoco manda esos dos campos a soporte (`lastClosedMonthFee` y `pendingStatementsCount` ausentes), y la UI ya los trata como opcionales.
- **Restaurantes** (`restaurants-directory.tsx`): sin el botón «Registrar restaurante» ni su formulario. El buscador («Nombre, RUT, correo, teléfono, sucursal o slug») sirve para soporte y propietario; el texto de ayuda `searchHint` explica que el correo y el teléfono deben escribirse completos y que el RUT sirve con o sin puntos; la tarjeta (`RestaurantCard`, exportada para la prueba) muestra el slug.
- **Detalle** (`restaurant-detail.tsx`): los campos van dentro de un `<fieldset disabled>`, no hay botón Guardar (un aviso explica por qué) y no hay botón Activar o Desactivar. El botón «Ver como» no lo toca este cambio. Ver «Detalle del restaurante para soporte».
- **Leads**: soporte ve la lista y el detalle, pero el estado se muestra como etiqueta y no como selector (`leads-list.tsx`, `isPlatformSupport`). El servidor responde 403 `PLATFORM_OWNER_REQUIRED` a `PATCH /leads/:leadId` si soporte lo intenta. El buscador de leads también casa por teléfono, tal como se guardó.
- **Ajustes** (`platform-settings.tsx`, `setting-row.tsx`): con `session.isPlatformSupport` las filas reciben `readOnly`, que oculta «Editar» y «Restaurar por defecto» pero deja el valor, su origen y «Historial»; el diálogo de edición nunca se monta para soporte, y los textos son los de solo lectura (`PlatformSettings.introReadOnly`, `sourceTipTextReadOnly`, `invalidInDbReadOnly`). El servidor sigue respondiendo 403 a `PATCH /platform/settings`. El recorrido `platform-settings` enseña a editar y por eso sigue solo para propietarios.

## Detalle del restaurante para soporte

Todo vive en `src/widgets/platform-dashboard` y se muestra igual a soporte y propietario (la página es `RoleGate allow="platform"` y las rutas del servidor aceptan a los dos roles).

| Pieza | Archivo | Qué muestra |
| --- | --- | --- |
| Tarjeta de cada persona del equipo | `ui/restaurant-member-card.tsx` | Correo como enlace `mailto:`, marca de «Administrador principal», último ingreso, bloqueos de PIN de ingreso y de aprobación, bloqueo de ingreso con correo (minutos que faltan), «Sin PIN definido», estado del correo de recuperación (enviado, en cola o fallido con intentos), solicitudes de recuperación en la última hora («N de 3») y dispositivos de notificaciones push |
| Por qué no puede ingresar | `lib/access-blockers.ts` | `restaurantAccessBlockers` (restaurante desactivado, sin sucursales activas) se muestra **una vez** sobre la lista; `memberAccessBlockers` (cuenta desactivada, sin activar, sin roles activos, roles solo en sucursales desactivadas) va dentro de la tarjeta de la persona |
| Estado operativo | `ui/restaurant-attention-card.tsx`, `lib/restaurant-attention.ts` | Último pedido y último pago, el problema de la cuenta de pago (que el servidor repite en cada sucursal) como una sola fila «Todo el restaurante», y por sucursal activa sus alertas o «Todo en orden» |
| Cambios hechos por Sazono | `ui/restaurant-activity-card.tsx` | Hasta 10 cambios: fecha, nombre de pila del operador («Equipo Sazono» si no se conoce) y «Campo: antes → después» con nombres de campo traducidos; un campo sin etiqueta no se imprime |
| Comisión de Sazono | `ui/restaurant-fee-card.tsx` | Hasta 6 períodos emitidos: mes, estado (Emitido, Pagado, Condonado, Anulado), ventas netas, tasa, arrastre (solo si no es cero) y monto, con la moneda del restaurante. Sin acciones ni notas |
| Marco común y carga | `ui/insight-card.tsx`, `ui/lazy-restaurant-cards.tsx` | `InsightCard` (sección con título, esqueleto, error con «Reintentar»). Las tres tarjetas se cargan con `next/dynamic` (`ssr: false`), así que son chunks aparte y no pesan en la primera carga de la ruta |

Reglas que conviene no romper:

- Los campos nuevos de la respuesta son todos opcionales en los tipos (`shared/types/analytics.ts`): un backend más viejo no tiene que romper la página, y un campo ausente no imprime nada.
- Nunca se dice «Nunca ha ingresado» a una persona activa: el servidor guarda unos 31 días de sesiones, así que `lastActiveAt` nulo se muestra como «Sin ingresos en los últimos 30 días» (y «Aún no ha ingresado» solo si la cuenta está invitada).
- Los bloqueos de ingreso son una foto del momento y salen de memoria de una instancia del backend (con varias instancias pueden estar atrasados): por eso hay un botón «Actualizar» en la tarjeta del equipo que vuelve a pedir el detalle.
- Cada nueva tarjeta de datos del servidor sigue el mismo patrón: su propia consulta con clave bajo `["admin","restaurants", ...]`, de modo que `invalidate()` tras guardar o cambiar el estado la refresca.

## Equipo de plataforma (`/admin/platform-team`)

Solo propietarios. Página `src/app/[locale]/admin/platform-team/page.tsx` y widget `src/widgets/platform-team`.

| Pieza | Archivo |
| --- | --- |
| Página con las dos tarjetas y el botón de crear | `ui/platform-team.tsx` |
| Tabla de cuentas y confirmaciones | `ui/admins-card.tsx` |
| Diálogo «Crear cuenta de soporte» | `ui/create-support-dialog.tsx` |
| Sesiones de soporte recientes | `ui/support-sessions-card.tsx` |
| Validación, contraseña y ayudas de fila (con pruebas) | `lib/team-form.ts` |
| Claves de React Query | `lib/query-keys.ts` |
| Cliente de API y tipos | `src/shared/api/platform-team-api.ts`, `src/shared/types/platform-team.ts` |

### API usada

| Acción | Llamada |
| --- | --- |
| Listar cuentas | `GET /platform/admins` → `{ items: [{ id, email, firstName, lastName, role, status, createdAt, isSelf }] }` |
| Crear cuenta | `POST /platform/admins` con `{ email, firstName, lastName, password, role: "SUPPORT" }`. Desde la UI solo se crea soporte |
| Activar, desactivar, cambiar rol | `PATCH /platform/admins/:adminId` con `{ status }` o `{ role }` |
| Sesiones recientes | `GET /platform/support-sessions?limit=50` (el cliente limita `limit` a 50 y acepta `restaurantId`) |
| Mis sesiones abiertas (soporte y propietario) | `GET /platform/support-sessions/mine?limit=50` (`supportSessionsApi.listMine`). Solo se envía `limit`: el operador lo decide el servidor por el token |
| Estado operativo, cambios y comisión de un restaurante | `GET /restaurants/:id/attention`, `GET /restaurants/:id/activity?limit=10` y `GET /restaurants/:id/fee-summary` (`adminApi.getRestaurantAttention`, `getRestaurantActivity`, `getRestaurantFeeSummary`). Soporte y propietario |
| Terminar una sesión | `POST /platform/support-sessions/:sessionId/end` → `{ sessionId, endedAt }` (`supportSessionsApi.end`) |

Claves de React Query: `["platform-team","admins"]` y `["platform-team","support-sessions"]`. Tras crear o cambiar una cuenta se invalida la primera; un error también la invalida para mostrar el estado real.

### Comportamiento

- **Tabla de cuentas**: nombre (con la marca «Tú» en la propia), correo, rol, estado, fecha de creación y acciones. El estado reutiliza `Shared.staffStatus`. Desde 768 px es una tabla; debajo de eso cada cuenta es una tarjeta (sin scroll horizontal) con las mismas acciones. El aviso «i» de los roles está junto al título de la tarjeta, así se ve en las dos presentaciones.
- **Cuenta propia**: «Desactivar» y «Cambiar rol» van deshabilitados con el texto visible «No puedes cambiar tu propia cuenta» y enlazado por `aria-describedby`. El servidor igual responde `PLATFORM_ADMIN_SELF_CHANGE`.
- **Desactivar y activar**: `ConfirmDialog` con los textos `ConfirmActions.admin.platform-admin-deactivate` y `platform-admin-activate`.
- **Cambiar rol**: un botón que alterna entre los dos roles. Es una confirmación fuerte: `ConfirmDialog` con el impacto (`platform-admin-promote` en rojo, `platform-admin-demote` en ámbar) y hay que escribir una palabra (`PROPIETARIO` o `SOPORTE`; `OWNER` o `SUPPORT` en inglés). Si el servidor rechaza (`PLATFORM_LAST_OWNER`, por ejemplo) el diálogo se cierra y el motivo sale en un aviso.
- **Crear cuenta de soporte**: correo, nombre, apellido y contraseña inicial con el botón de mostrar u ocultar (`PasswordInput`). El rol es fijo (Soporte) con un aviso «i» que explica qué puede y qué no puede hacer. Los errores se muestran al salir del campo o al enviar.
- **Contraseña**: la regla obligatoria es la de la API, de 8 a 72 caracteres, igual que el cambio y el restablecimiento de contraseña (`MIN_PASSWORD_LENGTH`, `MAX_PASSWORD_LENGTH`). Además hay dos recomendaciones que no bloquean (letras y números; 12 caracteres o más, o un símbolo) y un medidor de tres tramos (`checkPassword`). La contraseña no se recorta.
- **Sesiones de soporte recientes**: persona, restaurante, motivo (3 líneas, completo en el atributo `title`), inicio y fin o estado (`ACTIVE`, `ENDED`, `EXPIRED`). Una sesión activa muestra cuándo vence. Las sesiones `ACTIVE` traen el botón **Terminar sesión** (solo propietarios, que es quien puede abrir esta página): abre un `ConfirmDialog` ámbar (`ConfirmActions.admin.platform-support-session-end`) y llama `POST /platform/support-sessions/:sessionId/end`. Tras terminar, o si falla, se invalida la lista para mostrar el estado real (la ruta es idempotente: repetirla devuelve el mismo `endedAt`). Los errores salen por `apiErrorMessage` (`SUPPORT_SESSION_NOT_FOUND`, `PLATFORM_OWNER_REQUIRED`). Igual que la tabla de cuentas, desde 768 px es una tabla y debajo son tarjetas. Un aviso «i» junto al título explica qué es «Ver como».
- Estados de carga (esqueletos), vacío (`EmptyState`) y error (aviso con «Reintentar») en las dos tarjetas.
- Los avisos «i» usan `LazyInfoTip` (`shared/ui/lazy-info-tip.tsx`): el botón se pinta al instante y la ventana emergente (Base UI Popover y Floating UI, unos 18 KB gzip) se carga en el primer toque. Reciben el texto por props; no cargan un namespace propio.

### Errores

Los once códigos de este bloque están en `ApiErrors.codes` (es y en), con causa y acción: `PLATFORM_OWNER_REQUIRED`, `IMPERSONATION_READ_ONLY`, `IMPERSONATION_FORBIDDEN`, `SUPPORT_SESSION_NOT_FOUND`, `SUPPORT_SESSION_ENDED`, `SUPPORT_SESSION_LIMIT`, `PLATFORM_ADMIN_NOT_FOUND`, `PLATFORM_ADMIN_SELF_CHANGE`, `PLATFORM_LAST_OWNER`, `PLATFORM_ADMIN_EMAIL_IN_USE` y `PLATFORM_ADMIN_INACTIVE` (una cuenta desactivada que abre «Ver como»). Las mutaciones usan `apiErrorMessage`, así que un código nuevo solo pide su entrada en esos dos archivos.

## Mensajes y peso

- Claves de la ampliación para soporte (es y en, mismo espacio de la ruta): `RestaurantsDirectory.searchLabel`, `searchPlaceholder` y `searchHint`; `RestaurantDetail.refresh`, `refreshAria`, `access.*`, `insights.*`, `attention.*`, `activity.*` (con `fields.*`) y `fees.*` (con `status.*`); `PlatformSettings.introReadOnly`, `sourceTipTextReadOnly` e `invalidInDbReadOnly`; `ViewAs.dialog.limit*`; `AdminActivity.actorPlatformNamed` y las acciones `SUPPORT_SESSION_STARTED`, `SUPPORT_SESSION_ENDED`, `TABLE_ZONE_STAFF_CHANGED`, `PREPARATION_STATION_CREATED`, `PREPARATION_STATION_UPDATED` y `MENU_ITEM_DELETED`; `Reports.orderDetail.subtotal` y `tax`. La ruta `page/admin/restaurants/[restaurantId]` declara además `RestaurantOverview.attention` en `route-namespaces.json` (se reutilizan las etiquetas del panel del restaurante en vez de duplicarlas).
- Namespace nuevo `PlatformTeam` (es y en), registrado en `src/i18n/route-namespaces.json` como `page/admin/platform-team`, junto con las cuatro confirmaciones `ConfirmActions.admin.platform-admin-*` y la de terminar una sesión (`ConfirmActions.admin.platform-support-session-end`). Las confirmaciones no entran en `page/admin/team` ni en las demás rutas.
- `AdminShell.navPlatformTeam` y `Shared.roles.PLATFORM_SUPPORT` son las únicas claves que viajan en todas las rutas de admin y staff. `RestaurantDetail.supportReadOnly` es el aviso del detalle.
- Presupuesto de peso: la ruta `/[locale]/admin/platform-team` y las ya existentes `/[locale]/admin/settings` y `/[locale]/admin/system` quedaron registradas en `scripts/route-budgets.json` con el techo en baseline + 3 KB (ver `r5-d18-carga-diferida-presupuestos.md`).

## Pruebas

Vitest, solo lógica pura (el entorno es `node`):

- `src/shared/lib/platform-role.test.ts`: rol según el perfil, con el caso del token sin `platformRole`.
- `src/widgets/admin-shell/lib/resolve-role-gate.test.ts`: `platformOwner` para propietario, soporte (redirige a `/admin`) y personal de restaurante (denegado).
- `src/widgets/admin-shell/lib/platform-nav.test.ts`: el menú de cada rol.
- `src/shared/api/platform-team-api.test.ts`: rutas, métodos, cuerpo, tope de `limit` y código de error del dominio.
- `src/shared/api/support-sessions-api.test.ts`: la ruta, el método y los errores de terminar una sesión.
- `src/widgets/platform-team/lib/team-form.test.ts`: validación del formulario, reglas de contraseña y ayudas de fila.
- Ampliación para soporte: `platform-nav.test.ts` (soporte ve Ajustes), `setting-row.test.ts`, `access-blockers.test.ts`, `restaurant-attention.test.ts`, `restaurant-member-card.test.ts`, `restaurant-insight-cards.test.ts` (carga, error, vacío y listo de las tres tarjetas), `restaurants-directory.test.ts`, `admin-api.test.ts` y `support-sessions-api.test.ts` (rutas y métodos nuevos) y `src/features/help/model/support-help.test.ts` (qué guías de ayuda ve soporte).

## Cómo agregar algo

- **Una ruta solo para propietarios**: `RoleGate allow="platformOwner"` en la página y `ownerOnly: true` en `PLATFORM_NAV`.
- **Un control de escritura en una pantalla compartida**: ocultarlo con `useAdminSession().isPlatformSupport` (o `isPlatformOwner`). La UI no es la barrera. Ejemplo reciente: `SettingRow` recibe `readOnly` y no pinta «Editar» ni «Restaurar por defecto».
- **Una lectura nueva de plataforma para soporte**: primero la ruta del servidor (debe figurar en `SUPPORT_CAN_USE` de `controller-contracts.spec.ts`), luego el método en `admin-api.ts` con tipos opcionales, y la tarjeta con `InsightCard` y `lazy-restaurant-cards.tsx`.
- **Un rol nuevo**: `PlatformAdminRole` en `shared/types/platform-team.ts`, `resolvePlatformRole`, `PLATFORM_NAV` y las claves `Shared.roles.*` y `PlatformTeam.roles.*`.
