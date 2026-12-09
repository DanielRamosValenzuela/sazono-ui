# R7: roles de plataforma y equipo de plataforma (UI)

Interfaz de los dos roles del panel de Sazono (`OWNER` y `SUPPORT`) y de la página `/admin/platform-team`. El modelo, el JWT y los permisos del servidor están en `sazono-backend-monolith/docs/59-roles-de-plataforma.md`. «Ver como» (sesiones de soporte dentro de un restaurante) tiene su propia pieza en `src/features/view-as`; aquí solo está lo que comparten: los códigos de error y la tabla de sesiones recientes.

## Roles

| Rol | Qué ve y hace |
| --- | --- |
| `OWNER` (propietario) | Todo: resumen, restaurantes (editar, activar, desactivar, cupo de sucursales, registrar), leads, facturación, ajustes, estado del sistema y el equipo de plataforma. |
| `SUPPORT` (soporte) | Solo consulta: resumen sin KPIs financieros, restaurantes (solo lectura), leads (solo los ve; no cambia el estado) y estado del sistema. Puede usar «Ver como». No ve facturación, ajustes ni el equipo. |

`useAdminSession()` expone `isPlatformOwner` e `isPlatformSupport`, derivados de `user.platformRole` con `resolvePlatformRole` (`src/shared/lib/platform-role.ts`). Un `platform_admin` sin `platformRole` cuenta como `OWNER`: los tokens anteriores a la migración no traen el claim y el servidor los trata igual. Un perfil de restaurante nunca es ninguno de los dos.

El servidor es quien manda: un `SUPPORT` que llame a una escritura recibe `403 PLATFORM_OWNER_REQUIRED`. La UI solo evita ofrecer lo que va a fallar.

## Navegación y accesos

- `widgets/admin-shell/lib/platform-nav.ts` define el menú del `platform_admin` (`PLATFORM_NAV`, con `ownerOnly`) y `platformNavFor(isOwner)`. `admin-shell.tsx` solo le pone el ícono a cada entrada.
- Propietario: Resumen, Restaurantes, Leads, Facturación, Ajustes, Estado del sistema y Equipo de plataforma. Soporte: Resumen, Restaurantes, Leads y Estado del sistema.
- `RoleGate` acepta un valor nuevo, `allow="platformOwner"` (`resolve-role-gate.ts`). Se aplica a `/admin/billing`, `/admin/settings` y `/admin/platform-team`. Un soporte que abre una de esas rutas va a `/admin` (el mismo `redirectPlatform` de los accesos de plataforma a rutas de restaurante). Las rutas compartidas siguen con `allow="platform"`.
- La etiqueta del rol en el menú sale de `Shared.roles.PLATFORM_ADMIN` o `PLATFORM_SUPPORT`.

## Pantallas para soporte

- **Resumen** (`platform-overview.tsx`): oculta las tarjetas «Cuota del último mes» y «Estados de cuenta pendientes» (vienen del módulo de facturación). Deja la de leads nuevos.
- **Restaurantes** (`restaurants-directory.tsx`): sin el botón «Registrar restaurante» ni su formulario.
- **Detalle** (`restaurant-detail.tsx`): los campos van dentro de un `<fieldset disabled>`, no hay botón Guardar (un aviso explica por qué) y no hay botón Activar o Desactivar. El botón «Ver como» no lo toca este cambio.
- **Leads**: soporte ve la lista y el detalle, pero el estado se muestra como etiqueta y no como selector (`leads-list.tsx`, `isPlatformSupport`). El servidor responde 403 `PLATFORM_OWNER_REQUIRED` a `PATCH /leads/:leadId` si soporte lo intenta.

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

## Cómo agregar algo

- **Una ruta solo para propietarios**: `RoleGate allow="platformOwner"` en la página y `ownerOnly: true` en `PLATFORM_NAV`.
- **Un control de escritura en una pantalla compartida**: ocultarlo con `useAdminSession().isPlatformSupport` (o `isPlatformOwner`). La UI no es la barrera.
- **Un rol nuevo**: `PlatformAdminRole` en `shared/types/platform-team.ts`, `resolvePlatformRole`, `PLATFORM_NAV` y las claves `Shared.roles.*` y `PlatformTeam.roles.*`.
