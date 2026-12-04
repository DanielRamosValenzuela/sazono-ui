# Frontend Architecture

## Recomendacion principal

Para este proyecto recomiendo:

- Next.js App Router en `src/app/`
- capas FSD bajo `src/`
- rutas de Next delgadas
- routing localizado con `next-intl`
- logica de negocio fuera de los route segments

No recomiendo meter toda la app directamente en `app/` a medida que crece. Para este producto eso se vuelve desordenado muy rapido.

## Recomendacion concreta

### Estructura

```text
src/
  app/
    [locale]/
      layout.tsx
      error.tsx
      not-found.tsx
      page.tsx
      [...rest]/
      ingresar/
      r/
        [slug]/
          login/
      privacidad/
      terminos/
      split/
      pago/
        retorno/
      admin/
        layout.tsx        # monta AdminShell (sidebar), comun a /admin y /staff
        page.tsx           # OverviewSwitch: resumen platform_admin o restaurante
        restaurants/
          page.tsx          # RestaurantsDirectory (platform_admin)
          [restaurantId]/
            page.tsx          # RestaurantDetail (platform_admin)
        team/
          page.tsx           # TeamPanel (ADMIN de restaurante)
        branches/
          page.tsx           # BranchesPanel (ADMIN de restaurante)
        leads/
        billing/
        payments/
        invoicing/
        impresion/
        terminales/
        actividad/
        reports/
      qr/
        receipt/
      staff/
        layout.tsx          # tambien monta AdminShell
        page.tsx
        menu/
        kitchen/
        caja/
        printing/
    api/
      backend/               # proxy server-side; soporta GET/POST/PATCH/PUT/DELETE
      pago/
        retorno/
    providers/
  components/
    ui/
  i18n/
  proxy.ts
  views/
    home/
    qr-entry/                 # monta widgets/qr-experience
    staff-dashboard/           # monta widgets/floor-console
    menu-studio/                # monta widgets/menu-studio
    kitchen-board/
    print-device/
    split-payment/
    payment-return/
    privacy/
    terms/
  widgets/
    admin-shell/                # sidebar + login + RoleGate + OverviewSwitch, comun a admin y staff
    platform-dashboard/          # resumen, gráficos y CRUD de restaurantes (platform_admin)
    restaurant-dashboard/         # resumen, sucursales y equipo (ADMIN de restaurante)
    floor-console/                 # sala y mesas (staff)
    menu-studio/                    # constructor de carta (ADMIN de sucursal)
    qr-experience/                   # carta, carrito, pago y pedidos del comensal por QR
    admin-activity/
    admin-card-terminals/
    admin-printing/
    bill-discount/
    cash-register/
    counter-board/
    find-restaurant/
    footer/
    kitchen-board/
    payment-return/
    qr-receipt/
    reports/
    restaurant-login/
    site-header/
    split-payment/
    tax-invoicing/
  features/
    admin-session/                    # useAdminSession: sesion, roles, refresh compartidos
    android-back/
    bill-payment/
    cash-gate/
    menu-availability/
    mercado-pago-checkout/
    payment-method-picker/
    pin-login/
    print-client/
    push-notifications/
    terminal-charge/
  entities/
  shared/
    api/                                # http-client, admin-api, auth-api, floor-api, menus-api, billing-api, qr-api
    ui/                                  # form-controls, charts, stat-card, confirm-dialog, confirm-button, page-shell...
    lib/                                  # format.ts (formatMoney), theme, use-client-ready
    config/
    types/
```

Nota: `views/admin-workspace` y `widgets/admin-console` existieron en una version anterior y fueron reemplazados por `widgets/admin-shell` + `widgets/platform-dashboard` + `widgets/restaurant-dashboard`, que cubren tanto el dashboard de plataforma como el de restaurante bajo un mismo shell con sidebar.

Estado actual del árbol (después de la auditoría, ver [doc 21](21-auditoria-arquitectura-y-convenciones-ui.md)):

- Las rutas, vistas, widgets y features que se agregaron desde esta recomendación están en el árbol de arriba. La tabla de la sección E del doc 21 lista cada ruta de `/admin` y `/staff` con su puerta de acceso (`RoleGate`, `StaffHomeGate` o `InactiveBranchesGate`), y los apartados E.1 a E.15 describen las pantallas.
- `src/entities` sigue siendo solo un README: los tipos de dominio viven en `shared/types` y las llamadas HTTP en `shared/api` (un archivo `<dominio>-api.ts` por dominio, todos sobre `http-client.ts`). Los nombres de entities, features y widgets de la sección "Ejemplos" son ilustrativos; los reales son los del árbol.
- `src/components/ui` contiene los primitivos de interfaz (estilo shadcn sobre Base UI, configurados en `components.json`) y `src/lib/utils.ts` el helper `cn`. Las piezas propias del producto, como `ConfirmDialog`, `TabBar` o `StatCard`, están en `src/shared/ui`.
- `src/i18n` define el routing de `next-intl` y los paquetes de mensajes por área (`area-messages.tsx`); `src/proxy.ts` es el middleware de `next-intl` y excluye `api`, `_next`, `_vercel` y las rutas con punto.
- El layout raíz de `[locale]` envuelve todo en `AreaIntlProvider area="base"`; un proveedor anidado reemplaza el paquete del padre. `admin/layout.tsx` y `staff/layout.tsx` usan sus áreas (`admin`, `staff`), y las pantallas públicas (`public`), del comensal (`diner`) y el login por restaurante (`login`) lo hacen en su propio `page.tsx`. Además, `staff/layout.tsx` monta `PrintClientRunner`, el cliente de impresión del dispositivo.

## Por que FSD si tiene sentido aqui

Porque tu frontend no es solo una landing ni una sola app lineal. Tendra por lo menos:

- QR client flow
- waiter flow
- admin onboarding flow
- cashier/supervisor flow
- kitchen/bar flow

FSD ayuda a separar:

- entidades del negocio
- acciones del usuario
- composicion de pantallas

## Donde NO me iria al extremo

No intentaria aplicar FSD como religion desde el dia uno.

Mi recomendacion:

- usar la idea de capas e import rules
- no crear slices vacios por deporte
- empezar con pocas slices bien nombradas

## Reglas de organizacion

1. `src/app/` de Next solo para rutas, layouts, proxy API y wiring de framework
2. `src/views` para composicion de pantallas
3. `src/features` para acciones de usuario
4. `src/entities` para conceptos de negocio
5. `src/shared` para piezas reutilizables sin logica de dominio
6. las pantallas localizadas viven bajo `src/app/[locale]` y delegan a `src/views`

## Ejemplos

### Esto es una entity

- `entities/order`
- `entities/bill`
- `entities/table-session`

### Esto es una feature

- `features/submit-qr-order`
- `features/pay-bill`
- `features/split-bill`
- `features/close-table-session`

### Esto es un widget

- `widgets/menu-browser`
- `widgets/cart-summary`
- `widgets/order-status-panel`

## Estado y fetching

Mi recomendacion inicial:

- server components para datos de lectura donde tenga sentido
- client components solo donde haya interaccion real
- no meter state global demasiado pronto
- usar stores solo para piezas realmente compartidas, por ejemplo carrito QR o mesa activa de mesero

Estado actual (detalle en el [doc 21](21-auditoria-arquitectura-y-convenciones-ui.md), secciones B, C y D):

- los `page.tsx` de `src/app/[locale]` son server components delgados: fijan el locale (`setRequestLocale`), generan los metadatos (`pageMetadata`) y montan una vista o un widget. La única página que lee datos del backend en el servidor es `r/[slug]/login`, que precarga el nombre del restaurante; el resto de las lecturas ocurre en el cliente
- los datos del servidor se piden con TanStack Query y las funciones de `src/shared/api`, todas sobre `apiRequest` (`http-client.ts`). `AppProviders` fija los valores por defecto: consultas con `staleTime` de 30 s, sin refetch al volver al foco y con reintentos solo ante errores transitorios; las mutaciones no se reintentan
- el estado global se limita a dos stores de Zustand: la sesión (`useAdminSessionStore`, persistida) y el estado del cliente de impresión (`usePrintClientStore`, en memoria). El carrito del comensal (`shared/lib/cart.ts`) y el borrador de pedido del mesero (`shared/lib/order-draft.ts`) viven en `sessionStorage`, no en un store
- los textos llegan al navegador por área con `AreaIntlProvider`: cada ruta envía solo los namespaces de su área y no el catálogo completo (los server components, como los metadatos, sí leen el archivo completo de `messages/`)

## Sesion administrativa actual

El proyecto ya tiene un punto unico para la sesion administrativa en `features/admin-session`.

Reglas actuales:

- `useAdminSession` es la fuente de verdad para `accessToken`, `refreshToken`, `accessTokenExpiresAt`, `user` y logout; esos cuatro campos persisten vía `partialize` del store (clave `sazono-admin-session`) en `localStorage` en la web y en `@capacitor/preferences` en la app nativa (`secure-storage.ts`)
- la duración del access token la fija el backend (`JWT_ACCESS_TOKEN_EXPIRES_IN`) y la UI no la asume: `accessTokenExpiresAt` sale de `expiresAt` en la respuesta de auth o, si falta, del `exp` del JWT. `use-admin-session.ts` agenda un refresh proactivo (`POST /auth/refresh`, ver doc backend 05) 60s antes de que expire (`SESSION_REFRESH_MARGIN_MS`), sin esperar a que la UI pegue un 401
- si una sesion persistida vieja no trae `accessTokenExpiresAt` (metadata faltante) pero si trae `refreshToken`, se intenta refrescar de entrada; si tampoco hay `refreshToken`, no se fuerza logout ahi mismo, se deja que la query de `auth/me` decida
- un 401 en cualquier llamada con token ya no depende de la query de `auth/me`: `apiRequest` lo entrega a `renewSessionToken` (`session-manager.ts`), que renueva la sesión con una sola promesa compartida (`inFlightRefresh`, ver doc 20). Con el token nuevo, `apiRequest` reintenta una vez las peticiones reproducibles (GET o con `Idempotency-Key`) y el resto de las mutaciones fallan con el código `SESSION_RENEWED` para que el usuario repita la acción; las rutas `/auth/*` no pasan por este mecanismo. `useSessionExpiryWatcher`, montado en `AdminShell`, instala ese manejador y reacciona a los 401 que llegan a los cachés de consultas y de mutaciones (con un enfriamiento de 5 s)
- en la query de `auth/me` solo un 403 se trata a mano: cierra la sesión con el aviso `AdminShell.accountDisabled`
- la sesión se cierra y se avisa con un toast solo cuando el refresh realmente falla (sin refresh token, o el POST devuelve error) o cuando el backend responde `RESTAURANT_INACTIVE`, caso en el que ni siquiera se intenta refrescar. El aviso es siempre un único toast (`id: "session-expired"`): `AdminShell.sessionExpired`, o `AdminShell.restaurantSuspended` si el código es `RESTAURANT_INACTIVE` — ya no hay logout silencioso
- `auth/me` se usa para bootstrap del perfil, rehidratacion y revalidacion puntual al volver al foco (`staleTime` de 5 minutos)
- widgets como `floor-console` y `menu-studio` no deben duplicar queries propias de sesion; todas sus llamadas HTTP pasan por `http-client.ts`/`apiRequest` y por eso comparten la renovación y el aviso de sesión expirada. El detalle del cliente HTTP, la renovación y el vigilante está en el [doc 21](21-auditoria-arquitectura-y-convenciones-ui.md), secciones C.1 a C.5

## Shell movil y tema (2026-10-06)

- Bajo `lg`, el header de `AdminShell` es un boton hamburguesa + logo que abre un panel lateral (secciones de navegacion, idioma/tema, usuario, cerrar sesion, boton X visible); se cierra solo al llegar a `lg`. El header es sticky y respeta el safe-area (`--safe-top` en `globals.css`; los cuatro tokens `--safe-*` y las demás convenciones de PWA y quioscos están en el [doc 21](21-auditoria-arquitectura-y-convenciones-ui.md), sección A.7).
- El layout usa el client component `ThemeBootstrap` (`src/shared/ui/theme-bootstrap.tsx`), que renderiza el script de tema solo en SSR; evita el error de consola de React 19 sobre la etiqueta `script` al cambiar de idioma.
- El dev server necesita `allowedDevOrigins: ["10.0.2.2"]` en `next.config.ts` para el WebView del emulador Android.

## Reglas para IA trabajando en frontend

1. No meter logica de negocio compleja directamente en archivos dentro de `app/`.
2. No mezclar UI de cliente QR con UI de mesero en el mismo componente salvo shell compartido.
3. Si algo representa onboarding administrativo o staff management, primero evaluar si vive en `views/admin-*`, `widgets/admin-*` o `features/admin-*`.
4. Si algo representa un concepto de negocio, primero evaluar si va en `entities`.
5. Si algo representa una accion del usuario, primero evaluar si va en `features`.
6. Si una sucursal puede cambiar una regla, no hardcodearla en UI.
7. Antes de dar por terminado un cambio de UI, recorrer la lista de verificación del [doc 21](21-auditoria-arquitectura-y-convenciones-ui.md): componentes del sistema de diseño, paquetes de mensajes por área, cliente HTTP y `Idempotency-Key`, manejo de errores y variables de entorno.
