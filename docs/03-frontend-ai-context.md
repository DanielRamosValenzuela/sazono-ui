# Frontend AI Context

## Lo que una IA debe entender antes de tocar este proyecto

Este frontend no es una app generica de ecommerce. Es una interfaz operativa para restaurantes con logica de mesa, cuenta compartida y estaciones internas.

## Contexto minimo de dominio

- una mesa tiene una sola sesion activa (excepcion: la mesa virtual de la sucursal admite varias sesiones concurrentes)
- una sesion tiene una sola cuenta activa
- QR usa prepago
- mesero puede crear orden postpago
- cocina y barra trabajan separadas
- la cuenta puede dividirse
- la mesa se cierra manualmente

## Prioridades de UX

### Cliente QR

- claridad
- rapidez en pago
- buena visualizacion de carta
- experiencia mobile first

### Mesero

- velocidad
- pocos taps
- busqueda rapida
- estado claro de la mesa

### Caja y supervisor

- visibilidad financiera
- acciones protegidas
- confirmaciones antes de cerrar o abandonar

## Lo que la IA debe evitar

- inventar reglas de negocio distintas a las docs raiz de Sazono
- asumir que todo pedido QR entra a cocina sin pago
- asumir que el split genera varias cuentas base
- diseñar UI del staff con la misma complejidad visual del menu QR

## Contratos que el frontend espera del backend

El frontend necesita contratos claros para:

- identificar mesa, sucursal y sesion desde QR
- consultar menu publicado
- crear orden QR
- reintentar pago QR
- crear orden de mesero
- consultar cuenta abierta
- ejecutar split bill
- cerrar mesa manualmente

## Estado actual del repo

- estructura FSD real en `src/` (`app`, `views`, `widgets`, `features`, `shared`)
- `next-intl` con locales `es`/`en`; textos redactados en lenguaje no tecnico para personal de restaurante (ver doc 05, seccion i18n)
- `widgets/admin-shell` unifica sesion, sidebar y guard de rol para `/admin` y `/staff` (antes cada ruta tenia su propio shell, lo que causaba perder el panel al navegar). Recibe un prop `area: "platform" | "staff"` que determina que pantalla mostrar cuando no hay sesion (ver doc 11)
- login separado por tipo de cuenta y por restaurante (ver doc 11): `/admin` sin sesion muestra login solo-platform_admin, `/staff` sin sesion no muestra formulario (pide el enlace del restaurante), `/r/[slug]/login` es el login exclusivo de cada restaurante
- el sidebar de `/staff/*` filtra los links "Menu"/"Kitchen" segun el rol real del staff (`useAdminSession().canAccessMenuStudio/canAccessKitchen/canAccessFloor`), no los muestra a cualquier staff por igual (ver doc 11)
- para trabajo de diseño/UI, hay skills instaladas en `~/.claude/skills/`: `frontend-design`, `ui-ux-frontend-design`, `ui-ux-pro-max`, y el pack de Emil Kowalski (`emil-design-eng`, `apple-design`, `animation-vocabulary`, `improve-animations`, `review-animations`) — invocarlas antes de trabajo visual nuevo en vez de improvisar convenciones
- dashboard de `platform_admin` (`widgets/platform-dashboard`) y dashboard del restaurante (`widgets/restaurant-dashboard`) con metricas, graficos y CRUD sobre restaurantes/sucursales/staff
- flujo completo de comensal QR (`widgets/qr-experience`): carta, carrito, pago con propina, seguimiento de pedidos
- backoffice de carta (`widgets/menu-studio`) y sala/mesas (`widgets/floor-console`) ya implementados y enlazados desde el sidebar
- sistema de diseño propio minimo: `components/ui/spinner.tsx`, `components/ui/skeleton.tsx`, `shared/ui/charts.tsx` (barras), `shared/ui/stat-card.tsx`, `shared/ui/confirm-button.tsx` (confirmacion en dos pasos para acciones delicadas). **Superado por doc 21:** las acciones delicadas se confirman hoy con `shared/ui/confirm-dialog.tsx` (`ConfirmDialog` y `useConfirm`) y `ConfirmButton` solo quedó en la facturación electrónica; el catálogo vigente de componentes (`InlineAlert`, `EmptyState`, `TabBar`, `BottomSheet`, `StatCard` y los controles de formulario) está en la sección A del doc 21
- `shared/lib/format.ts` centraliza `formatMoney`; mapea cada moneda a su locale nativo (CLP→es-CL, USD→en-US, etc.) porque el locale de interfaz (`es`/`en` sin region) no alcanza para que `Intl` elija el simbolo correcto
- `app/[locale]/error.tsx` como red de seguridad ante errores no capturados

## Siguiente paso sugerido para este repo

1. Modelo de monetizacion de la plataforma (no existe aun, ver doc backend 14)

Ya resuelto (ver doc 09 y sus referencias a docs 06-08; ver doc 10 para lo mas reciente):

- editar y archivar categorias/items existentes de la carta
- split bill simple desde el flujo QR
- buscador de productos para mesero
- reintento explicito de pago QR fallido
- filtros de rango de fechas en los dashboards de analytics
- imagen principal por producto, traducciones basicas (es/en), ordenamiento con drag-and-drop y preview de carta (doc 10)

Ya resuelto (ver doc 11):

- login separado por platform_admin / por restaurante (slug), sidebar filtrado por rol real, split-bill separado de agregar-orden en permisos de mesero
- PWA instalable para mesero/cocina (manifest, iconos generados, service worker conservador solo para el shell estatico, safe-area en `admin-shell` y pantallas de login)

Ya resuelto (ver doc 12):

- landing publica marketera (sin exponer `/admin`/`/staff`/`/qr`), formulario real de contacto/demo, pantalla "ya soy cliente" con buscador de restaurante, vista de leads en `/admin/leads`

Ya resuelto (ver doc 18 y doc 19):

- pasarela de pago real, hoy dos proveedores (Mercado Pago vía OAuth por
  restaurante, checkout embebido con tarjeta vía `features/mercado-pago-checkout`;
  Transbank Webpay vía conexión manual, redirección real fuera de la SPA y
  página de retorno), más panel de admin `/admin/payments` con una tarjeta
  por proveedor (conectar, pausar/reanudar, marcar preferido, desconectar).
  El backend puede devolver más de una pasarela conectada a la vez
  (`options[]`); el frontend muestra un selector solo cuando hay más de una
  opción. Todo implementado y activo por diseño; queda inactivo (fallback al
  pago manual de siempre) en cualquier restaurante que aún no haya conectado
  ninguna cuenta. **Esto cubre pedido QR y cuenta abierta completos** (los
  dos widgets usan `options[]` y soportan Transbank). **Participante de
  split queda afuera de esta cobertura**: `split-payment.tsx` sigue
  exclusivamente con el shape de una sola pasarela anterior a Transbank
  (`gatewayConnected`/`publicKey`, ver doc 18) y no tiene ningún camino de
  código hacia el picker ni hacia el redirect de Transbank, aunque el
  backend sí expone el endpoint de cobro para ese caso — es un gap conocido
  documentado en detalle en doc 19, sección "Gap conocido: split bill no
  soporta Transbank"

  **Superado por doc 19:** ese gap quedó cerrado el 2026-10-06.
  `split-payment.tsx` ya usa `options[]`, el selector `PaymentMethodOptions` y
  el redirect de Transbank (`setPaymentRedirectReturnPath` y
  `submitRedirectPaymentForm`); ver la sección "Split bill con Transbank
  (resuelto 2026-10-06)" del doc 19.
