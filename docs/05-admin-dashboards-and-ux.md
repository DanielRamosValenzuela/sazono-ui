# Dashboards Administrativos y Revision de UX

## Objetivo

Este slice cubre dos frentes que no formaban parte del MVP original pero eran necesarios para que el producto fuera usable por personal no tecnico:

1. una revision de UX completa (theme, textos, loaders, selects, espaciado)
2. dashboards administrativos reales para `platform_admin` y para el `ADMIN` de restaurante, en vez de las pantallas minimas de onboarding que existian antes

Nota: este documento describe el slice original y se corrigió donde el código actual ya no coincide. El estado vigente del sistema de diseño, la accesibilidad, los paquetes de mensajes por área, el manejo de errores y el catálogo de pantallas está en el [doc 21](21-auditoria-arquitectura-y-convenciones-ui.md).

## Shell administrativo unico

Antes, `/admin` (login + onboarding) y `/staff`/`/staff/menu` (sala y carta) tenian cada uno su propio shell de pagina, sin sidebar ni navegacion compartida. Esto causaba que el usuario "perdiera el panel" al moverse entre secciones.

Ahora `widgets/admin-shell` es el unico punto de entrada:

- `AdminShell` resuelve la sesión (`features/admin-session/model/use-admin-session.ts`) y, si la hay, monta un layout con sidebar fijo + header responsive. Sin sesión, `/admin` muestra `PlatformLoginScreen` (login solo de `platform_admin`) y `/staff` una pantalla de "falta iniciar sesión" con el enlace al login del restaurante (`/r/<slug>/login`, ver doc 11)
- el sidebar arma su navegación según el perfil: `platform_admin` ve *Resumen*, *Restaurantes*, *Leads*, *Facturación*, *Ajustes* y *Estado del sistema* (docs/r6-ajustes-de-plataforma-ui.md); un `ADMIN` de restaurante ve *Resumen*, *Equipo*, *Sucursales*, *Pagos*, *Facturación electrónica*, *Impresoras*, *Terminales de tarjeta* y *Actividad* (administración) más las entradas de operación que permite su rol: *Sala y mesas*, *Carta*, *Cocina*, *Caja* y *Reportes* (quien solo es cajero ve *Mis ventas* en lugar de *Reportes*; un supervisor que no es `ADMIN` ve solo *Resumen* entre las entradas de administración). La tabla completa está en la sección E del doc 21
- `RoleGate` protege rutas que requieren un perfil especifico (`platform`, `restaurantAdmin` o `reports`) y muestra una pantalla de "sin acceso" en vez de romper
- tanto `src/app/[locale]/admin/layout.tsx` como `src/app/[locale]/staff/layout.tsx` montan el mismo `AdminShell`, por eso el panel ya no se pierde al navegar entre `/staff`, `/staff/menu` y `/admin/*`

## Dashboard de plataforma (`widgets/platform-dashboard`)

- `platform-overview.tsx`: tarjetas de totales (restaurantes, sucursales, personas, pagos procesados), grafico de barras de pagos por mes (12 meses) y lista de los 5 restaurantes con mas ventas
- `restaurants-directory.tsx`: listado de restaurantes con formulario de registro (`bootstrap`) plegable; cada tarjeta enlaza al detalle
- `restaurant-detail.tsx`: edicion de datos del restaurante, activar/desactivar detrás de un `ConfirmDialog` (`shared/ui/confirm-dialog.tsx`, que al desactivar lista el impacto); guardar cambios en el `slug`, la moneda, la zona horaria o el RUT abre otro `ConfirmDialog` con el antes y el después; lista de sucursales y **equipo completo con correo** — antes esto no existia, solo se podia crear el restaurante sin poder verlo ni editarlo despues
- `leads-list.tsx` y `monthly-statements.tsx`: leads de la landing con su estado y estados de cuenta mensuales a los restaurantes (detalle en el doc 21, E.5 y E.6)

## Dashboard de restaurante (`widgets/restaurant-dashboard`)

- `restaurant-overview.tsx`: mesas ocupadas, cuentas abiertas, ventas de hoy, ticket promedio, gráfico del período elegido (por defecto 7 días; también 30 días o un rango personalizado), órdenes de hoy por estado, top productos, y accesos directos a Sala/Carta/Equipo. Sobre las tarjetas van el `SetupChecklist` y el `AttentionPanel` (doc 21, E.1)
- `branches-panel.tsx`: tarjetas de sucursal editables por secciones (general: nombre, dirección, estado y día de negocio; QR: pedidos por QR y división de cuenta; servicio: entrega parcial y automática y asignación de mesas; caja: caja abierta obligatoria y límites de reembolso; descuentos y propinas) con el equipo asignado a cada una visible. El modo de pago QR ya no se edita: hoy hay un único modo (`prepaid_order`) y se muestra como etiqueta. Incluye el flujo de bienvenida (`FirstBranchWelcome`) para el primer `ADMIN` sin sucursales
- `team-panel.tsx`: alta de personal y editor inline por persona (nombre, activar/desactivar, roles por sucursal con chips añadibles/removibles), más el enlace de acceso del equipo (`TeamLoginLink`, doc 21, E.13)
- `payments-panel.tsx`: conexión de Mercado Pago y Transbank (docs 18 y 19)

Ambos dashboards comparten `shared/ui/charts.tsx` (barras simples, sin libreria externa) y `shared/ui/stat-card.tsx`.

## Experiencia del comensal por QR (`widgets/qr-experience`)

`/qr` era un placeholder ("pendiente de implementar"). Ahora es un flujo movil completo:

- `menu-view.tsx`: carta con categorias navegables (chips + anclas), precios formateados, items agotados atenuados
- `cart-sheet.tsx` y `BottomSheet` (hoy en `shared/ui/bottom-sheet.tsx`): carrito en hoja inferior con notas del pedido; el envío se confirma con un `ConfirmDialog`
- `payment-sheet.tsx` (y `bill-pay-sheet.tsx` para pagar una cuenta abierta): pago con propina según los presets de la sucursal (por defecto 0/5/10% o monto libre; `resolveTipConfig` en `shared/lib/tip-config.ts`)
- `orders-list.tsx`: seguimiento de pedidos propios con estado traducido; la consulta de pedidos, que se refresca cada 10s, vive en `qr-experience.tsx`
- `assistance-actions.tsx`: botones "Llamar al mesero" y "Pedir la cuenta" (doc 21, E.4)

## Revision de UX

- **Fondo/theme**: `globals.css` tenia tres `radial-gradient` superpuestos en el `body` que generaban manchas en las esquinas; se eliminaron, dejando el fondo solido del theme
- **Selects**: todos usaban la flecha nativa del navegador pegada al borde; ahora `shared/ui/form-controls.tsx` usa `appearance-none` con un `ChevronDown` propio y separado
- **Botones**: `components/ui/button.tsx` no tenia `cursor-pointer` y los tamaños eran muy compactos (`lg` con `px-2.5`); se agrego el cursor y se aumento el padding en todos los tamaños
- **Loaders**: se agregaron `components/ui/spinner.tsx` y `components/ui/skeleton.tsx`, usados en todos los formularios (spinner en el boton mientras envia) y listas (skeleton mientras cargan)
- **Copy no tecnico**: se reescribieron ~290 valores por idioma en `messages/es.json`/`en.json` eliminando jerga (`backend`, `endpoint`, `token`, `GET /api/v1/...`, nombres de tabla) por lenguaje humano con un glosario fijo (carta, cuenta, mesa, pedido, sucursal, equipo, estacion...)
- **Inputs → Select**: idioma, moneda (8 opciones) y zona horaria pasaron de texto libre a `select` con opciones traducidas (el modo de pago QR dejó de ser un `select`: hoy hay un único modo, ver `branches-panel.tsx` arriba)
- **Formato de moneda**: `shared/lib/format.ts` (`formatMoney`) mapea cada moneda a su locale nativo (`CLP`→`es-CL`, `USD`→`en-US`, `EUR`→`de-DE`, etc.) porque el locale de interfaz (`es`/`en`, sin region) hace que `Intl` muestre `"3500 CLP"` en vez de `"$3.500"`
- **Error boundary**: `app/[locale]/error.tsx` muestra una pantalla de error amigable con boton de reintento en vez de una pagina en blanco ante un error no capturado
- **Script de theme en `<head>`**: el `<script dangerouslySetInnerHTML>` que aplica el theme antes del primer paint (hoy lo renderiza `ThemeBootstrap`, `src/shared/ui/theme-bootstrap.tsx`, dentro del `<head>` de `layout.tsx`) sigue el patron oficial documentado por Next para evitar flash de tema incorrecto (`node_modules/next/dist/docs/01-app/02-guides/preventing-flash-before-hydration.md`, seccion "Themes"); no es una mala practica, es la unica forma soportada de evitarlo sin flash

## Backend que soporta este slice

Ver doc 14 del backend (`14-platform-admin-and-analytics.md`): `GET/PATCH /restaurants`, `GET /restaurants/platform-metrics`, `GET/PATCH /branches`, `PATCH /staff/:id`, `GET /analytics/branches/:id/summary`.

## Lo que falta despues

- ~~split bill desde el flujo QR (backend listo)~~ — resuelto, ver doc 07
- ~~reintento explicito de pago fallido QR~~ — resuelto, ver doc 09
- ~~pantalla de caja/supervisor para abandono y deuda~~ — resuelto, ver docs 07 y 08
- ~~filtros de rango de fechas en analytics~~ — resuelto, ver doc 09
- ~~editar/archivar categorias e items existentes de la carta (backend solo soporta `create` hoy)~~ — resuelto, ver docs 09 y 10
