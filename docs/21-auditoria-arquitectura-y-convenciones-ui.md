# Auditoría de la UI: Arquitectura y Convenciones

## Objetivo

Este documento reúne lo que cambió en la UI durante la auditoría integral del producto y deja escritas las convenciones que se siguen desde ahora. Describe el código de `master` tal como quedó después del merge `r2-ui-contracts`: cada afirmación remite al archivo que la implementa, y lo que no se pudo comprobar en el repositorio está al final, en "Verificación".

Orden de lectura: A (sistema de diseño y accesibilidad), B (paquetes de mensajes por área), C (cliente HTTP, sesión y caché), D (rendimiento), E (catálogo de pantallas y flujos), F (manejo de errores) y G (variables de entorno). Los docs 02, 05 y 06 se corrigieron donde contradecían el código y apuntan a este; los docs 03, 14, 19 y 20 tienen una nota de superación. La tabla "Documentos previos superados" resume qué afirmaciones cambiaron.

## Qué fue la auditoría

- **Ronda 1.** 26 unidades de UI, cada una con su merge en `git log --oneline --first-parent` (desde `Merge ui-design-system-misc` hasta `Merge ui-small-mix-b`). Según los reportes de la auditoría resolvieron 385 clusters (grupos de causa raíz): sistema de diseño y modo oscuro, accesibilidad y targets táctiles, i18n, rendimiento, endurecimiento de infraestructura (proxy y cabeceras), sesión y multi-sucursal, y los flujos de sala, caja, cocina, pagos, QR, carta, reportes, impresión y facturación.
- **Integración.** Dos correcciones posteriores a los merges: `fe09a74` (los paquetes de mensajes por área cubren los namespaces nuevos y `/qr/receipt` usa el paquete del comensal) y `76913e0` (query keys sin access token, para que las invalidaciones coincidan).
- **Ronda 2** (`Merge r2-ui-halves` y `Merge r2-ui-contracts`). Completó los contratos con el backend (bandera de dueño, `restaurantSlug`, renovación de sesión ante 401, etiquetas dietarias, panel de atención) y construyó las pantallas que faltaban (leads, gestión de mesas, asistencia, bitácora, borrado en la carta, reemisión de estados de cuenta, estado QR sin pasarela, sucursales inactivas, botón Atrás de Android).
- **Reglas de código que impone ESLint** (`eslint.config.mjs`, sobre `src/**`, `*.config.*` y `scripts/**`): `curly` y `eqeqeq` obligatorios, `no-console` en aviso (solo se permite `console.warn` y `console.error`), `no-debugger`, `no-warning-comments` en aviso (`todo`, `fixme`, `xxx`), `reportUnusedDisableDirectives` y la regla propia `project/no-project-comments`, que marca como error cualquier comentario en el código fuente. Los bloques de código de esta documentación siguen la misma regla.
- **Pruebas.** En la auditoría no había pruebas automatizadas de UI; desde la ronda 5 hay dos suites, Vitest (`npm test`) y Playwright (`npm run test:e2e`), descritas en `pruebas-automaticas.md`. Las puertas del repositorio son ESLint, TypeScript (`tsc` o `next build`), `npm test` y `npm run test:e2e`.

## A. Sistema de diseño y accesibilidad

### A.1 Qué componente usar

| Necesidad | Componente | Reglas de uso |
| --- | --- | --- |
| Aviso, error de carga o estado informativo dentro de una pantalla | `InlineAlert` (`src/shared/ui/inline-alert.tsx`) | `tone` es `danger` (por defecto, `role="alert"`), `warning`, `info` o `success` (estos tres con `role="status"`); `role` se puede forzar. Reemplaza los paneles de error armados a mano (hoy lo importan 23 archivos). El error de una acción puntual (mutación) no va aquí sino en `toast.error(apiErrorMessage(...))` de Sonner. |
| Lista o panel sin datos, o filtro sin resultados | `EmptyState` (`src/shared/ui/empty-state.tsx`) | `title`, `description`, `icon` y `action` opcionales; borde punteado. Si hay una salida posible (crear, limpiar filtros) va en `action`. |
| Cifra o KPI | `StatCard` (`src/shared/ui/stat-card.tsx`) | `label`, `value` (texto ya formateado, por ejemplo con `formatMoney`), `hint`, `footer`, `icon`, `size` (`xs`, `sm`, `md` por defecto, `lg`) e `isLoading`, que cambia el valor por un `Skeleton`. `xs` es la variante compacta de la tira de KPI de Reportes. |
| Pestañas o filtros excluyentes | `TabBar` (`src/shared/ui/tab-bar.tsx`) | Genérico en el tipo del id. Props `tabs`, `value`, `onChange`, `label` (nombre accesible de la lista), `idPrefix`, `panelId` y `variant` (`pills` por defecto, o `segmented`). Implementa `role="tablist"`, `aria-selected`, `tabIndex` móvil (solo la pestaña activa vale `0`; las demás, `-1`) y las teclas Flecha, Inicio y Fin; cada pestaña mide al menos 44 px. `tabId(idPrefix, id)` entrega el `id` de cada pestaña para el `aria-labelledby` del panel. Lo usan leads, reportes, impresión y el tablero de mesa virtual. |
| Hoja inferior móvil | `BottomSheet` (`src/shared/ui/bottom-sheet.tsx`) | Requiere `onClose` y `labelledBy` (id del título). `footer` opcional queda fijo bajo el contenido; `showCloseButton` es verdadero por defecto. Atrapa el foco con Tab, lo devuelve al elemento previo al cerrar, bloquea el scroll del `body` y cierra con Escape salvo que el evento nazca dentro de un `[data-slot="dialog-content"]` anidado. Respeta `--safe-bottom`. Lo usan el carrito, el pago y el selector de modificadores del comensal, la consola de sala y las hojas de caja. |
| Diálogo modal | `Dialog`, `DialogContent`, ... (`src/components/ui/dialog.tsx`, sobre Base UI) | `DialogContent` trae un botón de cierre de 44 px en móvil y de 40 px desde el breakpoint `sm` (`size-11 sm:size-10`), con nombre accesible (`Shared.close`); `showCloseButton={false}` cuando el diálogo ya tiene sus botones; acepta `initialFocus`. |
| Confirmar una acción delicada | `ConfirmDialog` y `useConfirm()` (`src/shared/ui/confirm-dialog.tsx`) | Ver A.3. |
| Estado de un registro | `Badge` y `statusTone(status)` (`src/components/ui/badge.tsx`, `src/shared/lib/status-tone.ts`) | `statusTone` traduce códigos de estado (`PAID`, `PENDING`, `FAILED`, `VOID`, ...) a `success`, `warning`, `info`, `neutral` o `destructive`, que son también variantes de `Badge`. Un código desconocido da `neutral`. No definir mapas de color locales: agregar el código al mapa compartido. |
| Carga | `Skeleton` y `Spinner` (`src/components/ui/`) | `Skeleton` con la forma del contenido mientras carga una lista o tarjeta; `Spinner` (`role="status"`, nombre `Shared.loading`) dentro de botones en acción. |
| Imagen remota | `SafeImage` (`src/shared/ui/safe-image.tsx`) | Envuelve `next/image` y muestra un ícono neutro si la carga falla. El host debe estar en `IMAGE_HOSTS` (ver G). |
| Moneda y fechas | `src/shared/lib/format.ts` | `formatMoney` (mapea la moneda a su locale nativo), `formatAppDateTime` y `APP_TIME_ZONE` (`America/Santiago`). No formatear con `Intl` a mano. |

### A.2 Variantes de Button, Card y Badge

- `Button` (`src/components/ui/button.tsx`, cva sobre Base UI) tiene forma de píldora. Variantes: `default` (relleno `primary`), `outline`, `secondary`, `ghost`, `destructive` (tinte rojo suave, no relleno) y `link`. Tamaños: `default` y `lg` de 44 px de alto; `sm` (32 px) y `xs` (28 px) suben a 44 px en pantallas táctiles (`pointer-coarse:min-h-11`); `icon` (36 px), `icon-xs` e `icon-sm` también suben a 44 px en táctil; `icon-lg` mide 44 px fijos. Un botón solo de ícono lleva siempre `aria-label` o texto `sr-only`.
- La acción irreversible dentro de una confirmación no usa la variante `destructive` del botón: `ConfirmDialog` con `tone="destructive"` pinta un relleno sólido (`bg-destructive text-white`).
- `Card` (`src/components/ui/card.tsx`): `size` `default` o `sm`, `variant` `default` o `hero` (más redondeada, con vidrio y sombra; solo para cabeceras destacadas) y los subcomponentes `CardHeader`, `CardTitle`, `CardDescription`, `CardAction`, `CardContent` y `CardFooter`.
- `Badge`: `default`, `secondary`, `destructive`, `success`, `warning`, `info`, `neutral`, `outline`, `ghost` y `link`.

### A.3 Confirmaciones: `ConfirmDialog`, `useConfirm` y `ConfirmButton`

`ConfirmDialog` es el patrón único para acciones de impacto alto (publicar o duplicar carta, cerrar caja, cambiar estados de cuenta, conectar o pausar pagos, ediciones riesgosas de sucursal o restaurante, cerrar sesión, enviar un pedido QR, propinas altas). Props: `open`, `onOpenChange`, `title`, `description`, `impact` (recuadro con las cifras o consecuencias concretas), `confirmLabel`, `cancelLabel`, `tone` (`primary` por defecto, `warning` o `destructive`), `isPending`, `requireReason` (motivo obligatorio, mínimo 3 caracteres), `optionalReason`, `maxReasonLength` (500), `typedWord` (hay que escribir la palabra para habilitar el botón) y `onConfirm(reason?)`. El foco inicial cae en "Volver", no en el botón de confirmar, y mientras la acción corre no se puede cerrar.

Hay dos formas de usarlo. Declarativa, con estado propio (`open` y `onOpenChange`), como el diálogo de reemisión de estados de cuenta en `monthly-statements.tsx`. Imperativa, con `useConfirm()`, que devuelve `{ confirm, dialog }`: `confirm(opciones)` devuelve una promesa que resuelve `false` si se cancela, o `{ reason?: string }` si se confirma, y `dialog` debe renderizarse en el JSX. El ejemplo es el de la propina libre alta en `features/bill-payment/ui/bill-pay-dialog.tsx`, sin el código que lo rodea.

```tsx
const tTip = useTranslations("ConfirmActions.qr.qr-tip-custom");
const { confirm, dialog: confirmDialog } = useConfirm();

const ok = await confirm({
  title: tTip("title"),
  description: tTip("description"),
  confirmLabel: tTip("confirm"),
  tone: "warning",
  impact: tTip("impact", {
    tip: formatMoney(tipNumber, "CLP"),
    percent: Math.round((tipNumber * 100) / amountNumber),
    total: formatMoney(amountNumber + tipNumber, "CLP"),
  }),
});

if (ok === false) {
  return;
}
```

Los textos viven en `ConfirmActions.<ámbito>.<id>` con las claves `title`, `description`, `confirm` e `impact` (opcional). Ámbitos vigentes: `money`, `qr`, `staff`, `floor`, `menu` y `admin`. El namespace `Confirm` trae los textos genéricos del diálogo (Volver, Confirmar, motivo, contador). Una confirmación nueva agrega su entrada en ambos idiomas, no hardcodea el texto. Hoy hay excepciones con texto del namespace de su pantalla: los borrados del estudio de carta (`use-menu-deletes.tsx`, con `MenuStudio.itemDelete*`, `categoryDelete*`, `modifierGroupDelete*` y `modifierOptionDelete*`, porque interpolan nombres y conteos) y, en `floor-console.tsx`, el cierre de una mesa con pedidos sin entregar (`FloorConsole.closeUndelivered*`) y la confirmación de tomar una mesa asignada a otra persona (`FloorConsole.takeConfirm*`).

`ConfirmButton` (`src/shared/ui/confirm-button.tsx`, confirmación en dos pasos con rearme a los 4 segundos) quedó solo en la facturación electrónica (`tax-document-row.tsx` y `tax-provider-card.tsx`). El código nuevo usa `ConfirmDialog`.

### A.4 Formularios

`src/shared/ui/form-controls.tsx` es la única fuente de controles: `FieldGroup`, `FieldLabel`, `FieldHint`, `TextInput` y `SelectInput` (alto de 44 px; el select usa una flecha propia en vez de la nativa), `PasswordInput` (el botón de mostrar tiene `aria-label` y `aria-pressed`), `TextArea`, `NumberStepper` (botones con `aria-label` `Shared.decrease` y `Shared.increase`, valor en `aria-live="polite"`, `labelledBy` para agruparlo) y `CheckboxRow` (fila táctil de al menos 44 px). Los bordes de los controles usan `border-input`; los marcadores nativos de checkbox y radio usan `accent-color: var(--primary)`.

### A.5 Accesibilidad

- **Targets táctiles.** Toda superficie de staff (sala, cocina, caja, mesa virtual, carta) mantiene al menos 44 px en táctil: `size-11`, `h-11` o `min-h-11`, o los tamaños compactos de `Button` con `pointer-coarse:min-h-11`. Ejemplos: los botones del ticket de cocina (`size-11` en `kitchen-board.tsx`), `AvailabilitySwitch` (`size-11`, `role="switch"` con `aria-checked`), `DietaryTagPicker` (`min-h-11`, `aria-pressed`) y la franja de asistencia (`min-h-11`).
- **Nombres accesibles.** Botones de solo ícono con `aria-label` (por ejemplo el de mostrar contraseña y los del `NumberStepper`) o con `<span className="sr-only">` (cierre de `Dialog` y `BottomSheet`).
- **Foco y salto de contenido.** El layout raíz (`src/app/[locale]/layout.tsx`) renderiza un enlace "Saltar al contenido" (`Shared.skipToContent`) hacia `#main-content`; casi todas las pantallas ponen `id="main-content"` y `tabIndex={-1}` en su `<main>` (`PageShell`, `AdminShell` y los widgets de pantalla completa; las cuatro excepciones están en "Pendientes y deuda conocida"), y `globals.css` quita el contorno de `main:focus`. Los enlaces y botones tienen un anillo de foco visible global.
- **Escape y Atrás.** Los diálogos de Base UI y `BottomSheet` cierran con Escape. El hook de Atrás de Android reutiliza ese comportamiento (E.14), y `useHistoryOverlay(open, onClose)` (`src/shared/lib/use-history-overlay.ts`) agrega una entrada de historial por overlay abierto para que "Atrás" lo cierre en vez de salir de la pantalla; hoy lo usan la consola de sala y `add-order-sheet.tsx`.
- **Movimiento.** `prefers-reduced-motion` reduce transiciones y animaciones, salvo `.animate-spin`, que se conserva para los indicadores de carga.
- **Anuncios.** El tablero de mesa virtual anuncia en una región `aria-live` cuando un ticket queda listo, y los contenedores que muestran datos anteriores mientras recargan llevan `aria-busy` e `inert` (ver D.5).

### A.6 Modo oscuro y tokens de color

- Los colores salen de variables CSS de `src/app/globals.css` (`:root` y `.dark`), expuestas como colores de Tailwind mediante `@theme inline`. El código nuevo usa clases semánticas (`bg-card`, `text-muted-foreground`, `border-border`, `text-success`, `bg-warning/10`, `border-info/30`, `bg-destructive/10`) y no hex ni la paleta cruda de Tailwind.
- `--success`, `--warning` e `--info` (con su `-foreground`) son tonos de estado calibrados por tema: oscuros sobre fondo claro (luminosidad 0.45 a 0.50 en `:root`) y claros en `.dark` (0.80 a 0.85). Se usan como color de texto o borde sobre un tinte translúcido de sí mismos (`bg-success/12`), como hacen `Badge` e `InlineAlert`; `-foreground` es para texto sobre el token como relleno.
- `--primary` y `--destructive` son demasiado oscuros para texto sobre fondo oscuro. Por eso `globals.css` remapea, solo en `.dark`, `.text-primary`, `.text-destructive` y `.hover\:text-destructive:hover` a `--primary-ink` y `--destructive-ink` (más claros). Los rellenos sólidos siguen siendo `bg-primary text-primary-foreground`.
- `--input` es el color de borde de los controles y es más oscuro que `--border` para cumplir el contraste de componentes (`oklch(0.64 0.02 70)` en claro, `oklch(0.56 0.01 60)` en oscuro); `--border` queda para separadores decorativos.
- El tema se resuelve antes del primer render con `ThemeBootstrap` (`src/shared/ui/theme-bootstrap.tsx`, clave `sazono-theme` en `localStorage`, valores `light`, `dark` o `system`) y se cambia con `ThemeProvider` (`src/shared/lib/theme.tsx`).
- Deuda conocida: la paleta cruda de Tailwind no se erradicó. Algunos usos sí llevan su par `dark:` (por ejemplo `text-amber-700 dark:text-amber-300` en `publish-check-panel.tsx`). Los que no lo llevan son: los tintes translúcidos `border-amber-500/40 bg-amber-500/10` de `refund-dialog.tsx`, `bill-discount-dialog.tsx`, `printer-form-dialog.tsx`, `printers-tab.tsx`, `table-qr-print-sheet.tsx`, `attention-panel.tsx` y `terminal-charge-panel.tsx`; los puntos de estado de impresión `bg-emerald-500` (y `bg-amber-500` en `print-device-panel.tsx` y `print-status-indicator.tsx`); los íconos `text-emerald-600` y `text-amber-600` de `terminal-charge-panel.tsx` y `tax-provider-card.tsx`; la insignia `bg-orange-500` y el reloj `text-orange-500` de `floor-console.tsx`; el borde `border-amber-500/70` del ticket de cocina; y el relleno del `ConfirmDialog` en tono `warning` (`bg-amber-700 text-white`). En código nuevo se usan los tokens `warning` y `success`.

### A.7 Áreas seguras, PWA y quioscos

- `src/app/globals.css` define `--safe-top`, `--safe-bottom`, `--safe-left` y `--safe-right` como `max(env(safe-area-inset-*, 0px), var(--safe-area-inset-*, 0px))`, y `appViewport` (`src/shared/config/app-metadata.ts`) declara `viewportFit: "cover"`. Cabeceras, hojas y pies fijos usan esos tokens (`pt-[var(--safe-top)]`, `pb-[max(2rem,var(--safe-bottom))]`) en vez de `env()` directo (quedan dos usos directos: el cajón móvil de `site-header.tsx` y el aviso fijo de tickets nuevos de `kitchen-board.tsx`); el `Toaster` (`src/components/ui/sonner.tsx`) usa `--safe-top` para su desplazamiento.
- Bajo `/staff` (`AdminShell area="staff"`) el shell activa un endurecimiento tipo quiosco: pone `overscroll-behavior-y: contain` en el `html` (y lo restituye al desmontar) y agrega al contenedor `select-none [-webkit-touch-callout:none] [&_input]:select-text [&_textarea]:select-text`, de modo que no hay selección de texto ni menú de pulsación larga salvo en `input` y `textarea`. `/admin` no lo aplica.
- La PWA (`src/app/manifest.ts`, `display: "standalone"`) tiene `id` `/staff`, arranca en `/staff?source=pwa`, alcance `/`, sin orientación forzada, y atajos "Cocina" (`/staff/kitchen`) y "Caja" (`/staff/caja`). `public/sw.js`, que registra `ServiceWorkerRegistration` desde el layout de locale, es un service worker mínimo (caché `sazono-shell-v2`): precarga cinco íconos (`icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png` y `favicon.ico`) y `offline.html`; sirve esos íconos desde la caché primero; responde las navegaciones con `offline.html` solo si la red falla; y deja pasar todo lo demás (incluida `/api`), e ignora lo que no sea GET.

## B. Paquetes de mensajes por área

### B.1 Cómo se carga

- `src/i18n/request.ts` sigue cargando el archivo completo `messages/<locale>.json` y fija `timeZone: "America/Santiago"`. Es lo que ven los server components y `getTranslations` (por ejemplo, los metadatos de página).
- Al navegador solo llega lo que cada área deja pasar. `AreaIntlProvider` (`src/i18n/area-messages.tsx`) es un server component asíncrono: llama a `getMessages()`, filtra por namespace de primer nivel y renderiza `NextIntlClientProvider messages={...}`. Un provider anidado reemplaza los mensajes del padre en vez de combinarlos, por eso las áreas de lista de inclusión repiten `AppError` y `Shared`.
- `src/app/[locale]/layout.tsx` monta el área `base` (siempre presente) alrededor de `ApiErrorBridge` y de toda la app; cada layout o página monta su propia área encima.

```tsx
export default async function LocaleQrPage({ params }: LocalePageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <AreaIntlProvider area="diner">
      <QrEntryPage />
    </AreaIntlProvider>
  );
}
```

### B.2 Áreas y namespaces

| Área | Se monta en | Regla | Namespaces |
| --- | --- | --- | --- |
| `base` | `src/app/[locale]/layout.tsx` | `include` | `AppError`, `Shared`, `ApiErrors`, `NotFound` |
| `public` | `/`, `/ingresar`, `/privacidad`, `/terminos` | `include` | `AppError`, `Shared`, `HomePage`, `ContactSection`, `Footer`, `TermsPage`, `PrivacyPage`, `FindRestaurantScreen` |
| `login` | `/r/[slug]/login` | `include` | `AppError`, `Shared`, `AdminShell`, `RestaurantLoginScreen`, `PinLogin` |
| `diner` | `/qr`, `/qr/receipt`, `/split`, `/pago/retorno` | `include` | `AppError`, `Shared`, `Confirm`, `ConfirmActions`, `QrPage`, `QrReceipt`, `DietaryTags`, `Connectivity`, `SplitPayment`, `PaymentReturn` |
| `staff` | `src/app/[locale]/staff/layout.tsx` (junto con `PrintClientRunner` y `AdminShell area="staff"`) | `omit` | todo menos `publicOnly` y `adminOnly` |
| `admin` | `src/app/[locale]/admin/layout.tsx` (con `AdminShell area="platform"`) | `omit` | todo menos `publicOnly` y `staffOnly` |

Las tres listas de exclusión, tal como están hoy:

- `publicOnly`: `HomePage`, `ContactSection`, `Footer`, `TermsPage`, `PrivacyPage`, `FindRestaurantScreen`, `SplitPayment`, `PaymentReturn`, `RestaurantLoginScreen`, `PinLogin`.
- `adminOnly`: `AdminBilling`, `AdminBootstrap`, `AdminBranch`, `AdminConsole`, `AdminLeads`, `AdminPayments`, `AdminPrinting`, `AdminStaff`, `PlatformOverview`, `RestaurantDetail`, `RestaurantOverview`, `RestaurantsDirectory`, `Refunds`.
- `staffOnly`: `MenuStudio`, `MenuStudioPage`, `FloorConsole`, `CounterBoard`, `CashRegister`, `PrintClient`, `StaffPage`, `QrPage`.

Cruzando esas listas con los 55 namespaces de `messages/es.json`, 24 llegan a `staff` y a `admin` (`Shared`, `AppError`, `NotFound`, `Meta`, `ApiErrors`, `AdminShell`, `AdminPage`, `PlatformLoginScreen`, `StaffLoginRequired`, `ChangePassword`, `Confirm`, `ConfirmActions`, `Connectivity`, `KitchenBoard`, `Reports`, `Discounts`, `PrintErrors`, `TaxInvoicing`, `CardTerminals`, `MenuAvailability`, `QrReceipt`, `SetupChecklist`, `DietaryTags` y `AdminActivity`); 8 no llegan a `admin` (la lista `staffOnly`; `QrPage` además va al comensal); 13 no llegan a `staff` (la lista `adminOnly`); y 10 viajan únicamente a `public`, `login` o `diner` (la lista `publicOnly`). Ningún namespace queda fuera de todas las áreas.

### B.3 Cómo agregar un namespace

1. Crear el namespace de primer nivel en `messages/es.json` y en `messages/en.json` con las mismas claves. Los textos compartidos van en `Shared`; las confirmaciones, en `ConfirmActions.<ámbito>.<id>`; las listas con conteo usan plural ICU (por ejemplo `QrPage.cart_itemCount`: `{count, plural, one {1 producto} other {# productos}}`) y los términos siguen `docs/glosario.md`.
2. Decidir en qué áreas se renderiza el componente que llama `useTranslations("Nombre")`:
   - Rutas bajo `/staff` o `/admin`: las áreas `staff` y `admin` usan lista de exclusión, así que el namespace nuevo llega a ambas sin tocar nada. Si solo lo usa una, agregarlo a `staffOnly` o a `adminOnly` en `area-messages.tsx` para no enviarlo a la otra. Hoy `AdminActivity` y `SetupChecklist` solo se usan en pantallas de `/admin`, pero viajan también a `staff` porque no figuran en `adminOnly`.
   - Páginas públicas, login, comensal y base usan lista de inclusión: hay que agregar el nombre al arreglo `include` del área (y a `publicOnly` si no debe viajar a staff ni admin).
   - Un componente compartido que se monta en varias áreas exige que el namespace esté en todas ellas (por ejemplo, `Dialog` usa `Shared` y `ConfirmDialog` usa `Confirm`; por eso `diner` los incluye).
3. Los namespaces con subruta se piden completos (`useTranslations("ConfirmActions.floor.floor-take-table")`), pero el filtro se aplica al nombre de primer nivel (`ConfirmActions`).
4. Los títulos de página (`pageMetadata(key, { namespace })` en `src/shared/config/page-metadata.ts`) se resuelven en servidor con el archivo completo, de modo que `Meta` y `AdminShell` no necesitan estar en `base` para el `<title>`. Solo las páginas con `publicPath` son indexables y llevan `alternates`, Open Graph y Twitter; el resto sale con `robots: { index: false, follow: false }`.
5. Abrir la ruta y revisar la consola. El repositorio no configura `onError` ni `getMessageFallback`, así que un namespace o clave que falta se ve como el texto crudo `Namespace.clave` y deja un `console.error` (comportamiento por defecto de `use-intl` 4.13.1).

### B.4 Paridad es/en y qué la verifica

Hoy `messages/es.json` y `messages/en.json` tienen 3407 claves en 55 namespaces y los conjuntos de claves son idénticos. Ningún mecanismo del repositorio lo exige: no hay script, prueba, CI ni declaración tipada de mensajes, y `npm run lint` no mira los JSON. La paridad la comprobó el tooling de la auditoría, que vive fuera del repositorio. Para verificarla a mano:

```bash
node -e "const f=(o,p='')=>Object.entries(o).flatMap(([k,v])=>typeof v==='object'&&v!==null?f(v,p+k+'.'):[p+k]);const es=new Set(f(require('./messages/es.json')));const en=new Set(f(require('./messages/en.json')));console.log([...es].filter(k=>!en.has(k)),[...en].filter(k=>!es.has(k)))"
```

Debe imprimir dos arreglos vacíos. Un cambio de textos incluye esa comprobación; las claves huérfanas (ya sin uso) también se eliminan en ambos archivos.

## C. Cliente HTTP, sesión y caché

### C.1 `apiRequest` (`src/shared/api/http-client.ts`)

- Todas las llamadas pasan por `apiRequest<T>(path, { token, body, method, signal, headers, timeoutMs })`. La base es `publicEnv.apiBaseUrl`, que vale `"/api/backend"`: el navegador nunca habla directo con el backend; lo hace el proxy de Next (C.6). Los métodos de cada dominio viven en `src/shared/api/*-api.ts`.
- `ApiError(message, status, details, retryAfter)`. `code` devuelve `details.code` y, si el estado es 0, `NETWORK_ERROR`. `isApiTimeout(error)` identifica un timeout (estado 0 con `details.timeout`).
- Plazos: 60 s para GET, 30 s para mutaciones y 120 s para `FormData` (subida de imágenes). `timeoutMs` explícito los reemplaza; con `0` no hay temporizador, y solo lo usa el long-poll del cliente de impresión (`print/device/jobs/next`, en `print-device-api.ts`). Un timeout lanza `ApiError` con estado 0 y `details: { timeout: true }`, con el mensaje "La conexión está lenta. Revisa que la acción no se haya aplicado antes de reintentar.". Ese mensaje existe porque la mutación pudo haberse aplicado: `cart-sheet.tsx`, por ejemplo, invalida `["qr-orders", qrToken]` antes de avisar.
- `cache` es `"no-cache"` para GET y `"no-store"` para el resto.
- `fetchOk(input, init)` es la variante para descargas (CSV de reportes y de estados de cuenta, PDF de documentos tributarios): lanza `ApiError` pero no participa de la renovación por 401 de C.4.

### C.2 Reintentos y comportamiento sin conexión (`src/app/providers/app-providers.tsx`)

- Consultas: `networkMode: "offlineFirst"` (la primera petición sale aunque el navegador crea estar sin red; los reintentos se pausan), `staleTime` de 30 s y `refetchOnWindowFocus: false`. Regla de reintento: un error que no es `ApiError` reintenta hasta 2 veces; estado 0 (sin red), 1 vez; 4xx no reintenta, salvo 408 y 429; el resto (408, 429 y 5xx) reintenta hasta 2 veces. Un 401 nunca se reintenta.
- Mutaciones: `networkMode: "always"` y `retry: false`. Una mutación no se reintenta sola; solo se repite si C.4 aplica o si la pantalla lo decide.
- Cualquier 403 (de una consulta cuya clave no empieza con `"session"`, o de una mutación) invalida `["session","me"]` como máximo cada 30 s, para recoger cambios de rol o de sucursales hechos por un administrador.
- `OnlineStatusBanner` (`src/shared/ui/online-status-banner.tsx`, montado en `AdminShell` y en la experiencia QR) muestra un aviso sin conexión; al volver la red lanza un toast y ejecuta `invalidateQueries()`. `isTransientApiError` (`src/shared/lib/transient-api-error.ts`: error que no es `ApiError`, estado 0, 408, 429 o 5xx) decide cuándo la carta del comensal (`qr-experience.tsx`) y la pantalla del participante de un pago dividido (`split-payment.tsx`) muestran un estado de "sin conexión, reintentar" en lugar de un error definitivo; en el split además fija la política de reintento de la consulta del participante (hasta 2 reintentos, solo para errores transitorios).
- `public/sw.js` sirve cinco íconos desde caché y una página de respaldo (`public/offline.html`) para las navegaciones sin red; no cachea datos de la API (A.7).

### C.3 `Idempotency-Key`

Las operaciones que mueven dinero o crean pedidos envían la cabecera `Idempotency-Key` con una clave estable por intento. `newIdempotencyKey()` (`src/shared/lib/idempotency.ts`) usa `crypto.randomUUID()` con un respaldo. `useIdempotencyAttempt()` (`src/shared/lib/use-idempotency-attempt.ts`) entrega una función que devuelve la misma clave mientras la huella del contenido (`JSON.stringify` del payload) no cambie, y que se reinicia con `.reset()`: reintentar el mismo envío repite la clave, cambiar el contenido genera una nueva.

| Operación | Endpoint (método de la API) | Dónde se genera la clave |
| --- | --- | --- |
| Pedido de mesero | `POST /orders` (`ordersApi.createWaiterOrder`) | `useIdempotencyAttempt` en `widgets/floor-console/ui/add-order-sheet.tsx`; `reset()` al tener éxito, al detectar que la sesión de mesa ya no está activa y ante un rechazo definitivo; ante estado 0 o 5xx se conserva |
| Pedido del comensal | `POST /qr/tables/:qrToken/orders` (`qrApi.createOrder`) | `useIdempotencyAttempt` en `widgets/qr-experience/ui/cart-sheet.tsx`; la huella es el contenido del carrito |
| Cobro de una cuenta | `POST /payments/bills/:billId` (`paymentsApi.payBill`) | `features/bill-payment/ui/bill-pay-dialog.tsx`, con un `keyRef` propio (no usa `useIdempotencyAttempt`) y huella `monto`, `propina` y `método`; se descarta al tener éxito y ante rechazos definitivos, y se conserva ante estado 0, 5xx o `PAYMENT_IN_PROGRESS` |
| Cobro con terminal de tarjeta | `POST /branches/:branchId/terminal-charges` (`cardTerminalsApi.startCharge`) | `newKey()` local en `features/terminal-charge/ui/terminal-charge-panel.tsx` (un `useRef` por montaje); solo se renueva en `retry()`, cuando el usuario inicia un cobro nuevo |
| Movimiento de caja | `POST /branches/:branchId/cash-movements` (`cashApi.createMovement`) | `widgets/cash-register/ui/cash-sheets.tsx`: una clave por montaje de la hoja (`useState(newIdempotencyKey)`) |
| Descuento | `POST /branches/:branchId/bills/:billId/discounts` (`discountsApi.create`) | `widgets/bill-discount/ui/bill-discount-dialog.tsx`: una clave en estado que se renueva tras aplicar un descuento |
| Reembolso | `POST /branches/:branchId/payments/:paymentId/refunds` y `POST /branches/:branchId/bills/:billId/refunds/items` (`refundsApi.create` y `createItems`) | `widgets/reports/ui/refund-dialog.tsx`: una clave por montaje del diálogo, compartida por ambos endpoints |

Los pagos del comensal con tarjeta o redirección (`payOrder`, `payBill`, `startOrderRedirectPayment`, `startBillRedirectPayment`, `startSplitParticipantRedirectPayment` y `payBillSplitParticipant`, todos de `qr-api.ts`) no envían la clave. En su lugar, el checkout con tarjeta (`features/mercado-pago-checkout/model/use-card-checkout-payment.ts`) consulta cada 2 s, hasta 30 s, el estado real del pedido o de la cuenta y, si no puede confirmarlo, avisa con `pay_verifyUncertainToast` (`payVerifyUncertainToast` en el split) en vez de un error definitivo. En staff, ante un resultado incierto (estado 0 o 5xx), la pantalla conserva la clave, invalida las consultas relacionadas y muestra un texto de incertidumbre (`addOrderUncertain` en la hoja de pedido, `payUncertain` en el cobro).

### C.4 Renovación de sesión ante un 401

1. `apiRequest` reenvía a un manejador cuando la respuesta es 401, la petición llevaba token, la ruta no empieza con `/auth/` y hay un manejador instalado (`setUnauthorizedHandler`).
2. El manejador es `renewSessionToken(failedToken, error, onExpired)` de `src/features/admin-session/model/session-manager.ts`. Si el error es `RESTAURANT_INACTIVE` o `ACCOUNT_DISABLED`, no refresca y expira la sesión. `SESSION_REVOKED` y `REFRESH_TOKEN_REUSED` siguen el camino normal y terminan en el refresh, que falla con el mismo código y expira con `AdminShell.sessionClosedElsewhere` o `AdminShell.sessionReused`. En la web, antes de usar el refresh token, `startRefresh` relee el store desde `localStorage` y, si otra pestaña ya renovó (access token distinto y con más de 60 s de vida), no llama al servidor. Si el token del store ya es distinto del que falló (otra petición ya renovó), lo devuelve sin refrescar. Si no, llama a `refreshStoredSession`, que comparte una sola promesa en curso (`inFlightRefresh`): N peticiones simultáneas producen un único `POST /auth/refresh`.
3. Si el refresh es rechazado de forma definitiva (401, 403, 400, o no hay refresh token), `expireStoredSession` limpia el store, ejecuta `queryClient.clear()` y muestra un único toast con `id: "session-expired"`; si ya no hay tokens, no hace nada, de modo que no se duplican avisos. El mensaje es `AdminShell.sessionExpired` o `AdminShell.restaurantSuspended` según el código. `apiRequest` relanza entonces el 401 original. Un fallo transitorio del refresh (sin red o tiempo agotado, 429 por límite de peticiones, 5xx) no cierra la sesión: se conserva el store y `renewSessionToken` relanza ese error transitorio (no el 401), de modo que el llamador muestra el mensaje real (sin conexión, demasiadas solicitudes, error del servidor) en vez de "sesión expirada", las consultas se reintentan solas con la política del `QueryClient` y el siguiente 401 vuelve a intentar la renovación. Si el refresh falla de forma definitiva, una mutación o descarga cuyo `onError` muestre el mensaje del 401 puede repetir el aviso de sesión expirada además del toast único del store; es cosmético y la pantalla de ingreso aparece igual.
4. Con el token nuevo, la petición se reenvía una sola vez si es reproducible: método GET o con cabecera `Idempotency-Key`. Cualquier otra mutación no se repite sola: se lanza `ApiError` 401 con código `SESSION_RENEWED` ("Tu sesión se renovó. Vuelve a intentar la acción.", traducido en `ApiErrors.codes.SESSION_RENEWED`) para que el usuario repita la acción.

Esto cierra el hueco que describía el doc 02 (las llamadas de `floor-console` y `menu-studio` no refrescaban): ahora toda llamada con token pasa por este mecanismo. El mecanismo de promesa compartida del doc 20 sigue vigente, pero vive en `session-manager.ts` y no en `use-admin-session.ts`.

### C.5 Vigilante y ciclo de vida de la sesión

- `useSessionExpiryWatcher` (`src/features/admin-session/model/use-session-expiry-watcher.ts`, montado en `AdminShell`) instala el manejador de C.4 y además se suscribe a los cachés de consultas y de mutaciones: ante un 401 que llegó a la UI hace un `refreshStoredSession`, con un enfriamiento de 5 s (`UNAUTHORIZED_COOLDOWN_MS`). Ignora `SESSION_RENEWED` y trata `RESTAURANT_INACTIVE` y `ACCOUNT_DISABLED` expirando de inmediato.
- `useAdminSession` (`use-admin-session.ts`) programa un refresh proactivo 60 s antes del vencimiento (`SESSION_REFRESH_MARGIN_MS`; el vencimiento sale de `expiresAt` o del `exp` del JWT) y, si falta el vencimiento pero hay refresh token, refresca al montar. El perfil se consulta con `["session","me",accessToken]`, `staleTime` de 5 minutos y `refetchOnWindowFocus: true`; un 403 ahí cierra la sesión con el mensaje `accountDisabled`.
- `setSession` y el cierre de sesión ejecutan `queryClient.clear()`, para que no queden datos de la cuenta anterior. El logout nativo además desregistra el token FCM. `logout()` además avisa al servidor sin esperar (`POST /auth/logout` con el refresh token, `sessionApi`) para invalidar la sesión; `logoutEverywhere()` llama a `POST /auth/logout-all`, renueva una vez y reintenta ante un 401 y, si falla, deja la sesión local intacta (el diálogo de cerrar sesión de `AdminShell` tiene la casilla para cerrar también los otros dispositivos). En la web, el evento `storage` rehidrata el store para sincronizar pestañas. La semántica transitoria (estado 0, 429 y 5xx no cierran la sesión) y el único refresh en vuelo no cambian.
- La sesión se persiste con Zustand (`admin-session.store.ts`, clave `sazono-admin-session`: `accessToken`, `accessTokenExpiresAt`, `refreshToken`, `user`) sobre `secure-storage.ts`: `@capacitor/preferences` en la app nativa y `localStorage` en la web. `last-restaurant.ts` recuerda el slug del último restaurante (`sazono-last-restaurant-slug`) para armar `restaurantLoginHref`.
- Capacidades derivadas que usan las pantallas (todas desde `useAdminSession`): `isPlatformAdmin`, `isRestaurantAdmin`, `isRestaurantOwner` (verdadero salvo que el perfil diga `false`), `hasNoBranchRoles`, `hasOnlyInactiveBranches`, `adminBranches`, `supervisorBranches`, `canAccessFloor` (ADMIN, SUPERVISOR, WAITER, CASHIER), `canAccessMenuStudio` (ADMIN), `canAccessKitchen` (ADMIN, SUPERVISOR, KITCHEN, BAR), `canViewFullReports` (ADMIN, SUPERVISOR) y `canAccessReports` (esos más CASHIER).
- `RoleGate` (`allow="platform"`, `"restaurantAdmin"` o `"reports"`) protege las rutas de `/admin` y `/staff/menu`; `InactiveBranchesGate` muestra el mensaje específico cuando todas las sucursales del usuario están inactivas (cocina, caja e impresión, igual que la consola de sala).

### C.6 Proxy `/api/backend` y rutas API

- `src/app/api/backend/[...path]/route.ts` reenvía GET, POST, PATCH, PUT y DELETE a `API_BASE_URL`. Declara `dynamic = "force-dynamic"` y `maxDuration = 60`.
- Plazo hacia el backend: 60 s (`UPSTREAM_TIMEOUT_MS`). La excepción es el long-poll `print/device/jobs/next`, que solo escucha el `signal` de la petición entrante. En GET y HEAD el plazo se combina con ese `signal` (`AbortSignal.any`); en las mutaciones solo corre el plazo.
- Reenvía solo cabeceras conocidas: `Content-Type`, `Authorization`, `Idempotency-Key`, `User-Agent` y, en GET, `If-None-Match`. Devuelve `content-type`, `retry-after`, `etag` y `cache-control`; un 304 sale sin cuerpo. El GET exitoso y sin autenticación de `qr/tables/<token>/menu` responde con `Cache-Control: public, s-maxage=30, stale-while-revalidate=60`.
- Si existe `BACKEND_PROXY_SECRET`, el proxy calcula la IP del cliente (`x-real-ip` o el primer `x-forwarded-for`, solo si es una IP válida de hasta 256 caracteres) y agrega `X-Sazono-Client-Ip` y `X-Sazono-Proxy-Secret`.
- Errores propios del proxy: 504 con `{ message: "El servidor tardó demasiado en responder." }` ante un timeout, y 502 con `{ code: "UPSTREAM_UNREACHABLE", message: "No se pudo conectar con el servidor." }` si el backend no responde. `ApiErrors.codes.UPSTREAM_UNREACHABLE` los traduce.
- `src/app/api/pago/retorno/route.ts` recibe el POST (o GET) con el que Transbank devuelve al cliente y responde con una redirección 303 a `/es/pago/retorno` conservando `token_ws`, `TBK_TOKEN`, `TBK_ORDEN_COMPRA` y `TBK_ID_SESION`. Siempre usa el locale por defecto.
- El middleware de `next-intl` (`src/proxy.ts`) excluye `api`, `trpc`, `_next`, `_vercel` y las rutas con punto, de modo que estas rutas no reciben prefijo de locale.

### C.7 Convención de query keys

Las claves tienen la forma `[dominio, recurso, ...ids y filtros]` y no incluyen access tokens: así las invalidaciones por prefijo (`["floor"]`, `["billing"]`, `["floor","tables"]`) aciertan sin importar la sesión, y el caché no depende de un secreto que rota. Al iniciar sesión y al expirarla se hace `queryClient.clear()`.

```ts
["floor", "tables", branchId]
["floor", "counter-sessions", branchId, mineOnly]
["orders", "branch-ready-summary", branchId]
["orders", "published-menu", branchId]
["billing", "open-bills", branchId]
["kitchen", "tickets", branchId, stationId]
["admin", "branch-attention", branchId]
["menus", "publish-check", menuId]
["terminal-charges", "charge", branchId, chargeId]
["qr-orders", qrToken]
```

Excepciones que hoy siguen llevando un token en la clave: `["session","me",accessToken]` (`use-admin-session.ts`), `["print-device","me",token]` (token de emparejamiento de la tablet de impresión, `print-device-panel.tsx`) y `["admin","setup-checklist",token,branchId,...]` (`setup-checklist.tsx`). Las claves del comensal usan el token de la mesa (`["qr-menu", qrToken, locale]`, `["qr-orders", qrToken]`, `["qr-bill", qrToken]`, `["qr-receipt", qrToken, billId]`, `["qr-payment-config", qrToken]`) o del participante (`["split-participant", participantToken]`).

## D. Convenciones de rendimiento

### D.1 Carga diferida

- Los diálogos pesados de la consola de sala se cargan con `next/dynamic` y `ssr: false` en `widgets/floor-console/ui/lazy-dialogs.ts` (`AddOrderSheet`, `AbandonSessionDialog`, `ManageTableZonesDialog`, `ManageTablesDialog`, `OpenTableDialog`, `SplitBillDialog` y `BillDiscountDialog`). `preloadFloorDialogs()` los precarga 3 s después de montar la consola, de modo que el primer toque no espera la descarga. Un diálogo nuevo de la consola se agrega ahí.
- `widgets/reports/ui/reports-panel.tsx` carga cada pestaña de reportes con `dynamic` y un `Skeleton` de respaldo.
- Los plugins de Capacitor (`preferences`, `push-notifications`, `local-notifications`) y `qrcode` (`renderTableQr` en `src/shared/lib/table-qr.ts`) se importan dinámicamente: el bundle web no los paga.

### D.2 Prefetch

- `usePrefetchPublishedMenu` (`widgets/floor-console/model/published-menu.ts`) precarga la carta publicada 2 s después de montar la consola, solo para los roles ADMIN y WAITER (`PUBLISHED_MENU_ROLES`), con la clave `["orders","published-menu",branchId]` y `staleTime` de 15 s. Cuando se publica o se cambia la disponibilidad, esa clave se invalida.
- `AdminShell` hace `router.prefetch` de los destinos del menú lateral en un momento ocioso (`requestIdleCallback` con plazo de 4 s, o `setTimeout` de 1,5 s si no existe).

### D.3 `staleTime` y frescura

El valor por defecto es 30 s (C.2). Se baja a 0 donde un dato viejo cuesta dinero o confunde: el cobro con terminal activo de una cuenta y el cobro en curso (`staleTime` y `gcTime` en 0 en `bill-pay-dialog.tsx` y `terminal-charge-panel.tsx`), los descuentos de la cuenta y su vista previa, la división de cuenta (`split-bill-dialog.tsx`), el estado y las líneas de un reembolso (`refund-dialog.tsx`), la verificación previa a publicar la carta (`menu-editor-panel.tsx`, con `gcTime: 0`) y la renovación explícita del perfil (`refreshUser` en `use-admin-session.ts`). Se sube para datos que cambian poco: 15 s para la carta publicada que precarga la sala y para los documentos tributarios de una cuenta; 60 s para las terminales de tarjeta activas del diálogo de cobro, el personal de la bitácora, el cierre Z diario y el detalle de un pedido de reportes; 5 min para las capacidades de impresión de la sucursal, el inicio del día operativo, las opciones de filtro de reportes (con `gcTime` del doble) y el perfil de sesión; y `Number.POSITIVE_INFINITY` solo para las imágenes de QR ya renderizadas (`["floor","qr-preview",url]` y `["floor","qr-print",url]`). La carta del comensal se refresca cada 5 minutos (`MENU_REFETCH_INTERVAL`) y al volver a la pestaña.

### D.4 Polling

Toda consulta que se refresca sola declara su intervalo con `refetchInterval`. Las de sala, mesa virtual, cocina y caja lo envuelven con `pollInterval(ms)` (`src/shared/lib/poll-interval.ts`), que devuelve `false` cuando el último error fue un 403, para no seguir consultando una sucursal a la que el usuario perdió acceso.

| Dato | Intervalo | Dónde |
| --- | --- | --- |
| Mesas, cuentas abiertas y resumen de pedidos listos | 15 s (`FLOOR_REFETCH_INTERVAL`) | `floor-console.tsx` |
| Detalle de mesa abierto (sesión, cuenta, pedidos) | 10 s mientras la hoja está abierta | `floor-console.tsx` |
| Tablero de mesa virtual | 8 s si hay comida pendiente, 20 s en reposo; no refresca en segundo plano pero sí al volver a la pestaña | `counter-board.tsx` |
| Tickets de cocina | 8 s, también en segundo plano; se pausa mientras hay un cambio de estado en curso | `kitchen-board.tsx` |
| Caja (panel) / tarjeta de estado de caja | 15 s / 30 s | `cash-register-panel.tsx`, `cash-status-card.tsx` |
| División de cuenta | 8 s | `split-bill-dialog.tsx` |
| Panel de atención | 60 s | `attention-panel.tsx` |
| Cobro con terminal | 1,5 s mientras el cobro está activo | `terminal-charge-panel.tsx` |
| Reembolso | 3 s mientras está `PENDING` | `refund-dialog.tsx` |
| Trabajos de impresión / dispositivos e impresoras | 30 s (se detiene al paginar) / 15 s | `jobs-tab.tsx`, `devices-tab.tsx`, `printers-tab.tsx` |
| Documentos tributarios | 30 s la lista; por cuenta, 5 s mientras haya uno `PENDING` o 3 s (hasta 8 actualizaciones) mientras se espera el primero | `tax-documents-list.tsx`, `bill-tax-documents.tsx` |
| Pedidos y cuenta del comensal | 10 s | `qr-experience.tsx` |
| Comprobante del comensal | 8 s mientras un documento está `PENDING` | `qr-receipt.tsx` |
| Participante de split | 15 s mientras puede pagar | `split-payment.tsx` |
| Checkout con tarjeta de Mercado Pago | 2 s, con un plazo de 30 s | `features/mercado-pago-checkout` |

### D.5 Refresco guiado por push y por reanudación

- `use-push-registration.ts` (montado en `AdminShell`) trabaja con las notificaciones push solo en la app nativa y con un perfil de staff. Al recibir un push invalida consultas: `order.created` refresca `["kitchen","tickets"]` y `station-ticket.ready` refresca `["floor"]`, `["orders","branch-ready-summary"]` y `["orders","session"]`. Los tipos `PRINT_WAKE` y `order.created` emiten además el evento `sazono:print-wake` (el cliente de impresión lo escucha); `PRINT_WAKE` es silencioso y los demás programan una notificación local en el canal `sazono_alerts` o `sazono_silent`, según la preferencia de sonido. Al tocar una notificación navega a `/staff/kitchen` (`order.created`) o a `/staff` (`station-ticket.ready`).
- En la app instalada (nativa o `display-mode: standalone`), volver a primer plano invalida todas las consultas (`visibilitychange` en el mismo hook). El hook de Atrás de Android agrega otro refresco de reanudación, solo en la app nativa: si estuvo oculta 20 s o más, `invalidateQueries({ refetchType: "active" })`.
- Las consultas con `placeholderData: keepPreviousData` (sala, mesa virtual, cocina, estudio de carta, leads y las pestañas de reportes) conservan los datos anteriores mientras llega la nueva respuesta. Los contenedores de sala (mapa de mesas), mesa virtual, cocina y estudio de carta se marcan con `aria-busy` e `inert` mientras `isPlaceholderData`; los KPI de reportes solo usan `aria-busy` y se atenúan (`opacity-60`).

## E. Catálogo de pantallas y flujos nuevos o reformados

Resumen de rutas y puertas de acceso:

| Ruta | Puerta | Contenido |
| --- | --- | --- |
| `/admin` | `OverviewSwitch` (plataforma o restaurante) | Resumen |
| `/admin/restaurants`, `/admin/restaurants/[restaurantId]`, `/admin/leads`, `/admin/billing` | `RoleGate allow="platform"` | Plataforma |
| `/admin/team`, `/admin/branches`, `/admin/payments`, `/admin/invoicing`, `/admin/impresion`, `/admin/terminales`, `/admin/actividad`, `/staff/menu` | `RoleGate allow="restaurantAdmin"` | Administración del restaurante |
| `/admin/reports`, `/staff/caja` | `RoleGate allow="reports"` (la caja, además, `InactiveBranchesGate`) | Reportes y caja |
| `/staff`, `/staff/kitchen`, `/staff/printing` | `StaffHomeGate` en `/staff`; `InactiveBranchesGate` en cocina e impresión | Operación |

`RoleGate` usa `isPlatformAdmin`, `canAccessReports` o `isRestaurantAdmin` según `allow`; si se deniega, ofrece volver a `/admin` (si `canViewFullReports`) o a `/staff`. `StaffHomeGate` redirige a `/staff/kitchen` a quien solo tiene roles de estación (KITCHEN o BAR). El menú lateral de `AdminShell` (`widgets/admin-shell/ui/admin-shell.tsx`) se arma así: plataforma (Resumen, Restaurantes, Leads, Facturación); ADMIN de restaurante (Resumen, Equipo, Sucursales, Pagos, Facturación electrónica, Impresoras, Terminales de tarjeta, Actividad); supervisor sin ser ADMIN (solo Resumen); y, para staff, las entradas de operación según `canAccessFloor` (Sala y mesas), `canAccessMenuStudio` (Carta), `canAccessKitchen` (Cocina) y `canAccessReports` (Caja, y Reportes o "Mis ventas" si solo es CASHIER). Si no hay menú de administración y la operación tiene una entrada o ninguna, el shell se reduce a una cabecera sin barra lateral (`collapseToHeader`); así ve el rol KITCHEN o BAR, que no pasa por "Mesas".

### E.1 Resumen del restaurante y panel de atención

Ruta `/admin`. Lo ve el personal con sucursales como ADMIN o SUPERVISOR (`supervisorBranches`); quien no tiene ningún rol de sucursal ve `FirstBranchWelcome`. `RestaurantOverview` (`widgets/restaurant-dashboard/ui/restaurant-overview.tsx`) ofrece selector de sucursal recordado (`useRememberedBranch`, clave `sazono-active-branch`), rango de 7 días, 30 días o personalizado (máximo 92 días, con validación) y consume `adminApi.getBranchAnalytics`; muestra `StatCard`, gráficos y accesos directos. Encima van dos paneles. `SetupChecklist` consulta estaciones, cartas, mesas, Mercado Pago y Transbank, impresoras, personal, sesiones de caja y proveedor tributario de la sucursal (solo si el usuario es ADMIN de ella), muestra 7 pasos obligatorios más facturación opcional con enlace a cada pantalla y se descarta por sucursal (`localStorage`, clave `sazono-setup-checklist-dismissed:<branchId>`); no se muestra mientras carga, si se descartó o cuando los 7 pasos obligatorios ya están completos. `AttentionPanel` ("Requiere atención") llama a `GET /analytics/branches/:branchId/attention` (clave `["admin","branch-attention",branchId]`, sin reintentos, cada 60 s) y lista solo los ítems con `count > 0` y de un tipo conocido, cada uno con un enlace: `TAX_DOCUMENTS_FAILED` a `/admin/invoicing`, `PRINTERS_OFFLINE` a `/admin/impresion`, `TERMINAL_CHARGES_UNKNOWN` a `/admin/terminales`, `PAYMENT_ACCOUNT_ERROR` a `/admin/payments`, `STALE_TABLES` a `/staff` y `UNAVAILABLE_MENU_ITEMS` a `/staff/menu`. Si no hay ítems, o si la consulta falla, el panel no se muestra.

### E.2 Bitácora de actividad

Ruta `/admin/actividad` (`RoleGate allow="restaurantAdmin"`, widget `widgets/admin-activity`). El ADMIN elige una de sus sucursales y recorre `GET /branches/:branchId/audit-logs` (`audit-logs-api.ts`) con paginación por cursor (`useInfiniteQuery`, `limit=30`, `nextCursor`; clave `["audit-logs", branchId, filtros]`). Filtra por acción (la lista `KNOWN_ACTIONS` tiene su traducción `AdminActivity.actions.<CÓDIGO>`; una acción sin traducción se muestra con su código), por responsable (el personal sale de `adminApi.listStaff`) y por rango de fechas, cuyos límites de día se calculan en `America/Santiago` (`day-bounds.ts`). Cada fila muestra la acción, el responsable y su rol, el motivo y el antes y después en JSON plegable. La lista de acciones está duplicada del backend: un código nuevo se ve crudo hasta agregarlo a `KNOWN_ACTIONS` y a los mensajes.

### E.3 Gestión de mesas

Diálogo `widgets/floor-console/ui/manage-tables-dialog.tsx`, cargado de forma diferida desde la consola de sala. El botón "Gestionar mesas" lo ven ADMIN y SUPERVISOR (`FLOOR_CREATE_ROLES`). Ambos editan una mesa con `PATCH /floor/tables/:tableId` (código de hasta 20 caracteres, nombre de hasta 60, capacidad de 1 a 24, estado `AVAILABLE` o `DISABLED`; solo se envían los campos que cambiaron). Solo el ADMIN de la sucursal (`canAdmin`) puede rotar el QR (`POST /floor/tables/:tableId/rotate-qr`, con confirmación `warning` que avisa que el QR impreso deja de funcionar) y eliminar (`DELETE /floor/tables/:tableId`, con confirmación `destructive`). Los errores del backend se mapean en el propio diálogo: `TABLE_HAS_ACTIVE_SESSION`, `TABLE_HAS_HISTORY`, `TABLE_CODE_TAKEN`, `TABLE_CODE_RESERVED` y `TABLE_NOT_FOUND`. La creación de mesas sigue en el formulario de la consola. Todo invalida `["floor","tables"]`.

### E.4 Asistencia del comensal y franja de asistencia en sala

Comensal (`/qr`, `widgets/qr-experience/ui/assistance-actions.tsx`): los botones "Llamar al mesero" y "Pedir la cuenta" hacen `POST /qr/tables/:qrToken/assistance` con `{ type }`. Tras enviar, el botón queda bloqueado 30 s (`COOLDOWN_MS`) y, si el backend responde `alreadyRequested`, muestra un aviso informativo. Sala (`widgets/floor-console/ui/assistance-strip.tsx`): una franja lista las mesas con `table.assistanceRequests`; tocar una fila abre la mesa y el botón "Atendido" (ADMIN, SUPERVISOR, WAITER y CASHIER) llama a `POST /floor/tables/:tableId/assistance/acknowledge` con `{ type }` e invalida `["floor","tables",branchId]`. El estado de la solicitud vive en el backend: tras recargar, el comensal no ve la solicitud pendiente hasta volver a pulsar.

### E.5 Workflow de leads

Ruta `/admin/leads` (`RoleGate allow="platform"`, `widgets/platform-dashboard/ui/leads-list.tsx`). Un `TabBar` filtra Todos, Nuevos, Contactados y Cerrados con los conteos de `GET /leads/summary`; la lista sale de `GET /leads?status&limit=20&offset` con paginación y `keepPreviousData` (si el backend respondiera un arreglo plano, `leadsApi.list` lo filtra y pagina en el cliente), y el estado de cada lead se cambia con un select (`PATCH /leads/:leadId` con `{ status }`), que invalida `["admin","leads"]`. `leadsApi.create` (`POST /leads`) es la captura pública de la landing.

### E.6 Reemisión de estados de cuenta

Ruta `/admin/billing` (`RoleGate allow="platform"`, `monthly-statements.tsx`). Lista `GET /platform/statements?period=`, detalle `GET /platform/statements/:restaurantId?period=`, cierre del período `POST /platform/statements/:period/finalize`, cambio de estado `PATCH /platform/statements/:restaurantId/:period` (PAID admite nota; WAIVED y VOID exigen motivo) y exportación CSV con `fetchOk`. Una fila en estado `VOID` ofrece "Reemitir" (`POST /platform/statements/:restaurantId/:period/reissue`) detrás de un `ConfirmDialog` en tono `warning` (`ConfirmActions.money.platform-reissue`): se recalcula con los datos actuales y el estado vuelve a Emitido, sin el pago ni las notas anteriores.

### E.7 Estudio de carta

Ruta `/staff/menu` (`RoleGate allow="restaurantAdmin"`, `widgets/menu-studio`).

- **Verificación al publicar.** `GET /menus/:menuId/publish-check` (`menusApi.getPublishCheck`; responde `null` ante un 4xx; clave `["menus","publish-check",menuId]`, sin caché). Los errores bloquean la publicación y los avisos aparecen en el impacto de la confirmación. Si la verificación trae errores, se abre un diálogo informativo que los lista junto con los avisos y solo permite cerrar; si no los trae, se abre el `ConfirmDialog` de publicación (`ConfirmActions.menu.menu-publish`), cuyo `impact` resume las categorías y productos (y la versión publicada que quedaría reemplazada) y lista los avisos. `PublishIssueList` (`publish-check-panel.tsx`) traduce los siete códigos `NO_ORDERABLE_ITEMS`, `ITEM_UNSATISFIABLE_GROUP`, `ITEM_STATION_INACTIVE`, `ITEM_PRICE_ZERO`, `GROUP_EMPTY`, `ITEM_PRICE_INVALID` y `OPTION_REQUIRED_SUBGROUP_UNAVAILABLE` (`MenuStudio.publishIssue_<CÓDIGO>`); un código sin traducción muestra el `message` del backend o, en su defecto, el propio código. Publicar es `POST /menus/:id/publish`; si el backend rechaza, `extractPublishIssues` lee el detalle del error.
- **Disponibilidad.** `features/menu-availability` (`useMenuAvailability` y `AvailabilitySwitch`) cambia un producto con `PATCH /menus/items/:id/availability` y una opción con `PATCH /menus/modifier-options/:id/availability`, parchea de forma optimista `["menus","detail"]` y `["orders","published-menu"]` y ofrece "Deshacer" en el toast. El mismo interruptor se usa en la hoja de pedido del mesero.
- **Borrado.** `use-menu-deletes.tsx` (cada borrado pasa por `useConfirm` en tono `destructive`, con textos `MenuStudio.*Delete*`): producto (`DELETE /menus/items/:id`); categoría (`DELETE /menus/categories/:id`; si tiene subcategorías solo avisa y no llama a la API, y `?cascade=true` se envía únicamente cuando la categoría tiene productos, con su cantidad en el `impact`); grupo de modificadores (`DELETE /menus/modifier-groups/:id`; un 409 `MODIFIER_GROUP_IN_USE` con `count`, `items` e `inPublishedMenu` abre una segunda confirmación para desvincularlo con `?detach=true`, salvo que el grupo esté en una carta publicada, caso en que solo avisa); y opción (`DELETE /menus/modifier-options/:id`, con un aviso en el `impact` si tiene grupos hijos). Tras borrar se invalidan `["menus","list"]`, `["menus","detail"]`, `["menus","modifier-groups"]` y `["orders","published-menu"]`. La carta completa se elimina con `DELETE /menus/:id`.
- **Etiquetas dietarias.** `src/shared/lib/dietary-tags.ts` define `GLUTEN`, `LACTOSE`, `NUTS`, `EGG`, `SEAFOOD`, `VEGETARIAN`, `VEGAN` y `SPICY`. `DietaryTagPicker` las edita en el producto, `DietaryTagBadges` las muestra en el editor y en la carta del comensal, y su namespace `DietaryTags` forma parte del área `diner`. El producto las envía como `dietaryTags` solo cuando cambiaron.

### E.8 Mesa virtual y cobro de cuentas

Mesa virtual (`widgets/counter-board`, dentro de la consola de sala con `FloorCounterToggle`; roles `COUNTER_ROLES`: ADMIN, SUPERVISOR, WAITER y CASHIER): lista `GET /floor/counter-sessions?branchId&mine`, abre con `POST /floor/counter-sessions`, renombra, entrega (`ordersApi.deliverOrder`, opcionalmente por tickets de estación), cierra o abandona. Los conjuntos de roles de la mesa virtual (`widgets/counter-board/ui/counter-roles.ts`) no son los de las mesas: cobrar, cerrar, abandonar y entregar corresponden a ADMIN, SUPERVISOR, CASHIER y WAITER, y el descuento y el split a ADMIN, SUPERVISOR y CASHIER (el split solo si la sucursal tiene `splitBillEnabled`). En las mesas de la consola de sala (`FLOOR_PAY_ROLES`, `FLOOR_ABANDON_ROLES`, `FLOOR_SPLIT_BILL_ROLES` y `DISCOUNT_ROLES` en `floor-console.tsx`) cobrar, abandonar, dividir y descontar son solo de ADMIN, SUPERVISOR y CASHIER. Cuando una cuenta tiene un cobro con terminal activo (`activeTerminalChargeId`), el tablero ofrece "Continuar cobro" en lugar de "Cobrar".

`BillPayDialog` (`features/bill-payment/ui/bill-pay-dialog.tsx`) es el diálogo de cobro compartido por mesas y mesa virtual. Elige método manual (`MANUAL_PAYMENT_METHODS`, como efectivo) o terminal; admite solo dígitos enteros (hasta 9) y valida que el monto sea mayor que 0 y no supere el saldo, y que la propina no supere el monto; pide confirmación (`ConfirmActions.qr.qr-tip-custom`) si la propina supera el 30 % del monto; en efectivo calcula el vuelto y sugiere hasta cuatro billetes (redondeos a 1000, 5000, 10000 y 20000); envía `POST /payments/bills/:billId` con `Idempotency-Key` por huella; exige caja abierta cuando la sucursal lo pide (`useCashGate`, `features/cash-gate`: ajuste `requireOpenCashSession` y `GET` de la caja actual; solo ADMIN, SUPERVISOR y CASHIER pueden abrirla); retoma un cobro con terminal activo (`GET /branches/:branchId/terminal-charges?billId&active=true`); y tras pagar muestra `BillTaxDocuments`. Invalida `["floor","counter-sessions"]`, `["floor","tables"]`, `["billing"]` y `["orders","branch-ready-summary"]`. Los presets de propina llegan por la prop `tipPresets` (por defecto `[0, 5, 10]`, `DEFAULT_TIP_PRESETS`); la consola de sala los resuelve con `resolveTipConfig` (`src/shared/lib/tip-config.ts`) a partir de los ajustes de la sucursal (`tipDefaultPercent` y `tipPresets`, con un máximo de 30 % y hasta 6 valores) y los pasa a `BillPayDialog` y a la mesa virtual.

### E.9 Terminales de tarjeta

Administración en `/admin/terminales` (`CardTerminalsPanel`, `RoleGate allow="restaurantAdmin"`, sucursales donde es ADMIN): CRUD de `/branches/:branchId/card-terminals` con adaptador `SIMULATED` o `MERCADO_PAGO_POINT`; pasar a modo real pide confirmación. El cobro (`features/terminal-charge/ui/terminal-charge-panel.tsx`) crea el cobro con `POST /branches/:branchId/terminal-charges` (con `Idempotency-Key`), consulta `GET .../terminal-charges/:chargeId` cada 1,5 s mientras está activo y recorre los estados `PENDING`, `SENT`, `APPROVED`, `DECLINED`, `CANCELLED`, `EXPIRED` y `UNKNOWN`. Al montarse retoma un cobro activo de la misma cuenta (`GET .../terminal-charges?billId&active=true`). Se puede cancelar (`POST .../cancel`) y, si queda `UNKNOWN`, resolver a mano (`POST .../resolve`): con `resolution: "NOT_CHARGED"`, o con `resolution: "APPROVED"` más número de operación (al menos 4 caracteres), método (`CREDIT_CARD` o `DEBIT_CARD`) y los últimos 4 dígitos de la tarjeta. Si el backend responde `TERMINAL_RESOLVE_NEEDS_APPROVAL` con una lista de aprobadores, el formulario pide elegir uno e ingresar su PIN (4 a 6 dígitos). Los errores se traducen con `CardTerminals.errors.<código>`, mediante un `useErrorText()` local del panel.

### E.10 Tablero de cocina y cancelación

Ruta `/staff/kitchen` (`views/kitchen-board`, `widgets/kitchen-board`; roles ADMIN, SUPERVISOR, KITCHEN y BAR). Tres columnas (Pendiente, En preparación, Listo) con arrastre (`@dnd-kit`) y botones de respaldo; el cambio de estado (`POST /kitchen/station-tickets/:id/status`) es optimista con reversión ante error. Mantiene la pantalla encendida (`useKeepAwake(true)`) y avisa de tickets nuevos con sonido y vibración (`use-new-ticket-alert.ts`; el sonido se activa con un toque). Cancelar un ticket solo está disponible para ADMIN y SUPERVISOR (`KITCHEN_CANCEL_ROLES`). `CancelTicketDialog` es un `Dialog` propio, no un `ConfirmDialog`: el foco inicial cae en "Volver" y el texto depende de `ticket.paymentPolicy` (`PREPAID`: el pedido ya está pagado y el reembolso lo hace Caja; `POSTPAID`: los productos se descuentan de la cuenta; sin política, un texto genérico que cubre ambos casos); si el backend responde `refundRequired`, un aviso (`cancelRefundNotice`) pide devolver el dinero desde Caja. KITCHEN y BAR ven en las columnas con un siguiente estado el botón "Avisar a un supervisor" (`ReportTicketDialog`: motivo obligatorio de hasta 200 caracteres, `POST /kitchen/station-tickets/:id/report`). Un 409 `REFUND_REQUIRED` u `ORDER_HAS_REFUNDED_ITEMS` se traduce con `apiErrorMessage`; cualquier otro 409 muestra `conflictError`.

### E.11 Pago del comensal sin pasarela

En `payment-sheet.tsx` y `bill-pay-sheet.tsx` (`widgets/qr-experience/ui`), `GET /qr/tables/:qrToken/payment-config` (clave `["qr-payment-config", qrToken]`, un reintento) devuelve las pasarelas disponibles. Si responde con éxito pero sin opciones, el restaurante no tiene pasarela: se muestra un `InlineAlert` en tono `warning` (`pay_noGatewayOrder` o `pay_noGatewayBill`) con la explicación `pay_descriptionOffline` y no se ofrece ningún botón de pago. Como red de seguridad, `use-qr-pay-error-text.ts` traduce `PAYMENT_IN_PROGRESS`, `TIP_TOO_HIGH`, `PAYMENT_EXCEEDS_REMAINING` y `BILL_HAS_ACTIVE_CHARGE`, y trata `PAYMENT_REJECTED` o cualquier 409 como "pago no disponible" (`pay_offlineUnavailableToast`); el pago dividido (`split-payment.tsx`) hace lo equivalente.

### E.12 Estados solo para el dueño

`isRestaurantOwner` (campo del perfil; `useAdminSession` lo expone como verdadero salvo que valga `false`) oculta lo que solo puede hacer el dueño: en `branches-panel.tsx` reemplaza el formulario de "Nueva sucursal" por un `InlineAlert` en tono `warning` (`ownerOnlyNotice`), y en `payments-panel.tsx` muestra el mismo aviso y pasa `canManage={session.isRestaurantOwner}` a las tarjetas de Mercado Pago y Transbank (conectar, pausar, reanudar, preferido y desconectar quedan de solo lectura).

### E.13 Enlace de acceso del equipo

`TeamLoginLink` (`widgets/restaurant-dashboard/ui/team-login-link.tsx`, dentro de `TeamPanel`) arma `${origin}/${locale}/r/${slug}/login` con `session.user?.restaurantSlug ?? getLastRestaurantSlug()`, comprueba que el restaurante existe (`authApi.getRestaurantBySlug`, clave `["restaurant-by-slug", slug]`) y ofrece copiar el enlace o compartirlo por WhatsApp (`wa.me`). Las pantallas "falta iniciar sesión" del staff y el login de plataforma usan `restaurantLoginHref(slug)`, que cae en `/ingresar` si no hay un slug recordado. La página de destino, `/r/[slug]/login` (`app/[locale]/r/[slug]/login/page.tsx`), es la única página que lee datos del backend en el servidor: consulta `GET /restaurants/by-slug/<slug>` con `API_BASE_URL` (`revalidate: 300`, plazo de 3 s), conserva solo `name` e `isActive` y se los pasa a `RestaurantLogin` como `initialRestaurant`; si la consulta falla, el widget la repite en el cliente con la clave `["restaurant-by-slug", slug]` (un reintento, salvo en un 404).

### E.14 Atrás de Android y reanudación

`useAndroidBackButton` (`src/features/android-back/model/use-android-back-button.ts`, montado una vez en `AdminShell`) atiende dos orígenes: el evento cancelable `sazono:android-back` de `window` (se registra siempre, pero ningún archivo de este repositorio lo despacha: lo emite el contenedor nativo, ver "Lo que no se pudo verificar") y, en la app nativa con el plugin `App` disponible, los eventos `backButton` y `appStateChange` de Capacitor. El plugin se declara con `registerPlugin("App")` desde `@capacitor/core`: el UI no depende del paquete `@capacitor/app` (`package.json` solo trae `core`, `local-notifications`, `preferences` y `push-notifications`), que debe estar instalado en el contenedor nativo. Orden de decisión: cierra el overlay más reciente (`[role="dialog"]` o `[role="alertdialog"]`, enviándole un Escape); si la ruta es exactamente `/staff` o `/admin` no consume el evento (con el plugin llama a `minimizeApp()`; con el evento propio deja que el contenedor decida); si no, `history.back()` cuando hay historial, o `replace` hacia `/admin` o `/staff`. Al consumir el evento llama a `preventDefault()`. En la web el hook no tiene efecto, porque nadie despacha el evento. Además implementa la reanudación (D.5).

### E.15 Otras pantallas retocadas

| Pantalla | Ruta | Código | API |
| --- | --- | --- | --- |
| Caja y arqueo | `/staff/caja` | `widgets/cash-register`, `features/cash-gate` | `cash-api.ts` |
| Reportes, reembolsos y descuentos | `/admin/reports` | `widgets/reports`, `widgets/bill-discount` | `reports-api.ts`, `refunds-api.ts`, `discounts-api.ts` |
| Facturación electrónica | `/admin/invoicing` | `widgets/tax-invoicing` | `tax-documents-api.ts` |
| Impresión (administración) | `/admin/impresion` | `widgets/admin-printing` | `printing-api.ts` |
| Cliente de impresión (tablet o navegador) | `/staff/printing` | `features/print-client`, `views/print-device` | `print-device-api.ts` (long-poll sin plazo) |
| Comprobante del comensal | `/qr/receipt` | `widgets/qr-receipt` | `qrApi.getReceipt` |
| Pago dividido y retorno de Transbank | `/split`, `/pago/retorno` | `widgets/split-payment`, `widgets/payment-return` | `qr-api.ts` |

## F. Manejo de errores

### F.1 Dónde viven los textos

- `ApiErrors` (en `messages/es.json` y `messages/en.json`) trae un texto por código en `ApiErrors.codes.<CÓDIGO>` (80 hoy, entre ellos `SESSION_RENEWED`, `NETWORK_ERROR`, `RESTAURANT_INACTIVE`, `BRANCH_INACTIVE`, `CASH_SESSION_REQUIRED`, `BILL_HAS_ACTIVE_CHARGE`, `REFUND_REQUIRED`, `ORDER_HAS_REFUNDED_ITEMS`, `TERMINAL_BUSY` y `CATEGORY_HAS_ITEMS`) y siete textos por estado: `network`, `sessionExpired`, `forbidden`, `rateLimited`, `server`, `validation` y `generic`.
- `ApiErrorBridge` (`src/shared/ui/api-error-bridge.tsx`, montado una vez en el layout raíz dentro del área `base`) registra el traductor y el locale; así `apiErrorMessage` funciona desde cualquier componente y desde cualquier área de mensajes.
- `src/shared/lib/error-copy.ts` (`useErrorCopy`) tiene el texto propio, en español e inglés, de `error.tsx` y `global-error.tsx`, que se renderizan sin proveedor de mensajes.

### F.2 Cómo se resuelve un error

El punto de entrada es `apiErrorMessage(error, fallback, { credentials })` (`src/shared/lib/api-error-message.ts`). `resolveApiErrorMessage` aplica este orden y se detiene en el primero que corresponde:

1. Si no es un `ApiError`: `fallback` o `generic`.
2. Si `error.code` tiene entrada en `ApiErrors.codes`: ese texto, con los parámetros ICU tomados de los campos de `details` que sean texto o número, más `seconds` (el `retryAfter` o 30).
3. Estado 0: `network`.
4. Estado 401: con `credentials: true` (formularios de login) el `fallback`; si no, `sessionExpired`.
5. Estado 429: `rateLimited`.
6. Estado 5xx (o menor que 400): `server`.
7. Estado 400 con `message` en arreglo (validación): `validation`.
8. En `es`, un `message` de texto del backend se muestra tal cual.
9. Estado 403: `forbidden`.
10. Si no: `fallback` o `generic`.

`getApiErrorCode` y `getApiErrorField` (`src/shared/lib/api-error-code.ts`) leen el código y los campos de `details` para decidir flujos. Un código nuevo del backend se agrega a `ApiErrors.codes` en ambos idiomas; el texto del backend en español es un último recurso, no el mecanismo.

### F.3 Mapeos locales y 409 amigables

Un 409 casi nunca se muestra crudo: cada pantalla lo traduce según su contexto, y varios casos refrescan los datos porque el 409 suele significar que el estado cambió.

| Pantalla | Qué mapea |
| --- | --- |
| `bill-pay-dialog.tsx` | `CASH_SESSION_REQUIRED` y los roles que no pueden abrir caja, `PAYMENT_IN_PROGRESS`, `TIP_TOO_HIGH`, `PAYMENT_EXCEEDS_REMAINING` (con `remainingAmount`) y `BILL_HAS_ACTIVE_CHARGE` |
| `terminal-charge-panel.tsx` | `TERMINAL_BUSY`, `BILL_HAS_ACTIVE_CHARGE`, `TERMINAL_CANCEL_REFUSED`, `TERMINAL_UNREACHABLE`, `IDEMPOTENCY_KEY_REUSED`, `TERMINAL_CHARGE_NOT_UNKNOWN` y los códigos `TERMINAL_RESOLVE_*`, con textos en `CardTerminals.errors` |
| `manage-tables-dialog.tsx` | Los cinco códigos `TABLE_*` de E.3 |
| `floor-console.tsx` | Código de mesa duplicado (error en el campo `code`); cerrar una mesa con pedidos sin entregar (`ORDERS_NOT_DELIVERED`) abre una confirmación que lista lo pendiente y permite forzar el cierre |
| `use-menu-deletes.tsx` | `MODIFIER_GROUP_IN_USE` con su detalle (flujo de desvincular); cualquier otro 409 refresca la carta |
| `stations-panel.tsx` | `STATION_IN_USE` con conteo y productos afectados |
| `kitchen-board.tsx` | `REFUND_REQUIRED` y `ORDER_HAS_REFUNDED_ITEMS` con su texto; otro 409, `conflictError` |
| `cart-sheet.tsx` | Un timeout invalida los pedidos y avisa; 400, 404 o 409 se tratan como carta desactualizada |
| `use-qr-pay-error-text.ts` y `split-payment.tsx` | Códigos de pago de E.11; en split, `SPLIT_OUT_OF_SYNC` y cualquier 409 refrescan al participante |

### F.4 Cómo agregar un error

1. ¿El código es genérico y sirve en varias pantallas? Se agrega a `ApiErrors.codes` (es y en); con eso `apiErrorMessage` ya lo traduce.
2. ¿Depende del contexto (qué botón, qué datos)? Se mapea en la pantalla con `getApiErrorCode` y un texto del namespace de la pantalla, y se deja `apiErrorMessage(error, fallback)` como último caso.
3. Si el error es un 409, decidir si hay que invalidar consultas.
4. Una mutación que crea dinero o pedidos distingue el resultado incierto (estado 0 o 5xx) de un rechazo definitivo (C.3).

## G. Variables de entorno

| Variable | Dónde se lee | Cuándo | Para qué | Valor y notas |
| --- | --- | --- | --- | --- |
| `API_BASE_URL` | `src/shared/config/server-env.ts` (getter `serverEnv.apiBaseUrl`); la usan el proxy y el `page.tsx` de `r/[slug]/login`, que consulta `GET /restaurants/by-slug/<slug>` en el servidor (`revalidate: 300`, plazo de 3 s) para precargar el nombre del restaurante | Servidor, en tiempo de ejecución | URL base del backend, con su versión (por ejemplo `https://host/api/v1`) | Se le quita la barra final. En producción es obligatoria: sin ella el proxy lanza `API_BASE_URL is not configured` en la primera petición (no al arrancar); la página de login por restaurante captura ese error y se muestra sin datos precargados. En desarrollo, por defecto `http://localhost:8080/api/v1`. El navegador nunca la ve: `publicEnv.apiBaseUrl` vale `/api/backend`, la ruta del proxy. |
| `BACKEND_PROXY_SECRET` | `serverEnv.proxySecret` | Servidor, en tiempo de ejecución | Secreto compartido con `PROXY_SHARED_SECRET` del backend (32 caracteres o más) para reenviar la IP real del cliente | Opcional. Definirlo solo donde la plataforma sobrescribe `x-forwarded-for` (Vercel); sin él no se reenvía ninguna IP. |
| `NEXT_PUBLIC_APP_URL` | `src/shared/config/public-env.ts` (`publicEnv.appUrl`), `src/shared/lib/table-qr.ts` y `src/shared/config/page-metadata.ts` (`siteUrl`) | Compilación (se incrusta en el bundle) | Dirección pública de la app: base de los QR de las mesas, `metadataBase`, `sitemap.xml` y `robots.txt` | Sin barra final. Sin ella los QR usan `window.location.origin` y `isQrBaseUrlUncertain` avisa; también avisa si el host no es público (`localhost`, `127.*`, `10.*`, `192.168.*`, `172.16-31.*`, `*.local`). Los metadatos usan `https://sazono-ui.vercel.app` por defecto. |
| `IMAGE_HOSTS` | `next.config.ts` | Al cargar la configuración de Next (compilación) | Hosts permitidos para imágenes de catálogo, separados por coma | Alimenta `images.remotePatterns` (ruta `/storage/v1/object/public/**`) y `img-src` de la CSP. Si no está definida, se usa el host del proyecto QA de Supabase que fija `DEFAULT_IMAGE_HOSTS` en `next.config.ts` (el mismo que trae `.env.example`). Cambiarla exige un despliegue nuevo. |
| `NEXT_PUBLIC_CONTACT_WHATSAPP` | `public-env.ts` (`contactWhatsapp`, `buildWhatsappHref`) | Compilación | Número de WhatsApp de la landing: sección de contacto y pie de página | Solo dígitos, sin `+` ni espacios. El marcador `56900000000` se trata como no definido y se ocultan los enlaces. |
| `NEXT_PUBLIC_CONTACT_EMAIL` | `public-env.ts` (`contactEmail`) | Compilación | Correo de contacto de la landing, los términos y la política de privacidad | Por defecto `hola@sazono.cl`. |
| `NEXT_PUBLIC_SUPPORT_CONTACT` | `src/widgets/admin-shell/ui/support-help.tsx` | Compilación | Destino del enlace "Ayuda" del menú lateral | Un correo (`mailto:`), una URL `http` o `https` tal cual, o un número (`https://wa.me/<dígitos>`). Vacío oculta el enlace. Figura en `.env.example`. |

- **Compilación frente a ejecución.** Las variables `NEXT_PUBLIC_*` se sustituyen al compilar: cambiar una requiere un build nuevo, no basta con reiniciar. `API_BASE_URL` y `BACKEND_PROXY_SECRET` se leen en el servidor en tiempo de ejecución: el proxy lo hace con cada petición (la ruta es `force-dynamic`) y la página de login por restaurante, al renderizarse. `IMAGE_HOSTS` se lee al cargar `next.config.ts`; trátala como variable de compilación.
- **Dónde configurarlas.** En local, copiar `.env.example` a `.env` (que `.gitignore` excluye). En Vercel, en Project Settings, sección Environment Variables, por entorno (Production, Preview y Development); un cambio solo alcanza a los despliegues nuevos. El repositorio no tiene `vercel.json`.
- **Valores en blanco.** `.env.example` trae varias variables vacías (`NEXT_PUBLIC_APP_URL`, `BACKEND_PROXY_SECRET`, `NEXT_PUBLIC_CONTACT_WHATSAPP`, `NEXT_PUBLIC_SUPPORT_CONTACT`). Todas las lecturas pasan por `envValue` (`src/shared/config/env-value.ts`): se recorta el valor y una cadena vacía o de solo espacios se trata igual que una variable sin definir, de modo que se aplica el valor por defecto (`siteUrl`, `IMAGE_HOSTS`, `API_BASE_URL` en desarrollo, `NEXT_PUBLIC_CONTACT_EMAIL`).
- **CSP.** `next.config.ts` envía `Content-Security-Policy-Report-Only` (no bloquea) con `img-src` derivado de `IMAGE_HOSTS`, y además `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy` y `Permissions-Policy`. `allowedDevOrigins: ["10.0.2.2"]` habilita el emulador de Android en desarrollo.

## Lista de verificación para un cambio de UI

1. Texto nuevo: claves en `es.json` y `en.json` con la misma forma, namespace alcanzable desde el área de la ruta (B.3), plurales ICU y términos del glosario.
2. Llamada nueva: método en `src/shared/api/<dominio>-api.ts` con `apiRequest`; clave de consulta sin tokens (C.7); `pollInterval` si se refresca sola (D.4).
3. Operación que crea dinero o pedidos: `Idempotency-Key` con `useIdempotencyAttempt` y tratamiento del resultado incierto (C.3).
4. Error nuevo: `apiErrorMessage(error, fallback)`; código genérico en `ApiErrors.codes`, mapeo local si depende del contexto (F.4).
5. Componente nuevo: reutilizar los de A.1; 44 px en superficies de staff; `aria-label` en botones de solo ícono; colores solo por tokens; áreas seguras con `--safe-*`.
6. Acción destructiva o de impacto: `ConfirmDialog` con su entrada en `ConfirmActions` (A.3).
7. Sin comentarios en el código y `npm run lint` limpio (el único aviso admitido hoy son los dos `no-console` de `use-push-registration.ts`).

## Documentos previos superados

| Doc | Afirmación anterior | Estado actual | Resolución |
| --- | --- | --- | --- |
| 02 | El árbol de `src/` no listaba las rutas de caja, cocina, impresión, bitácora, terminales ni `api/pago/retorno`; el proxy "soporta GET/POST/PATCH/DELETE" | Existen esas rutas y el proxy también acepta PUT | Corregido en doc 02 |
| 02 | Sesión: tokens "en localStorage", 401 solo en `auth/me` y llamadas de `floor-console` y `menu-studio` sin renovación | `localStorage` en web y Preferences en nativo; toda llamada con token pasa por la renovación de C.4 | Corregido en doc 02 |
| 02 | Estado y fetching: server components y sin estado global | TanStack Query para los datos del servidor; dos stores Zustand (la sesión, persistida, y el estado del cliente de impresión); el carrito QR y los borradores de pedido del mesero en `sessionStorage`; mensajes por área | Ampliado en doc 02 |
| 03 | "Sistema de diseño propio mínimo" con `confirm-button` como confirmación | A.1 a A.4; `ConfirmButton` quedó solo en facturación electrónica | Nota de superación en doc 03 |
| 05 | Menú del ADMIN sin Pagos, Facturación electrónica, Impresoras, Terminales ni Actividad; `RoleGate` sin `reports`; `LoginScreen` sin sesión; confirmación en dos pasos en el detalle de restaurante; modo de pago QR como `select`; `bottom-sheet` y `orders-view` en `qr-experience`; propina fija 0/5/10 %; script de tema en `layout.tsx`; pendientes ya resueltos | Ver E y A; `PlatformLoginScreen`; `ConfirmDialog`; un único modo de pago QR; `BottomSheet` en `shared/ui` y `orders-list.tsx`; presets de propina por sucursal; `ThemeBootstrap` | Corregido en doc 05 |
| 06 | Cocina (`KITCHEN`) con acceso a "Mesas" y dos ítems de menú; el rol de "Agregar pedido" sin `KITCHEN`; sondeo de cocina sin condiciones | `canAccessFloor` no incluye `KITCHEN` (commit `651b3e4`): ve solo "Cocina", el shell se reduce a cabecera y `/staff` redirige a `/staff/kitchen`; `FLOOR_ORDER_ROLES` sí incluye `KITCHEN` (como `ORDER_TAKING_ROLES` del backend); el sondeo se pausa durante un cambio de estado y se detiene ante un 403 | Corregido en doc 06 |
| 14 (D y E) | `KITCHEN` agregado a `canAccessFloor`; cocina con dos ítems y el sidebar normal; "Resumen" solo para `isRestaurantAdmin` | Igual que doc 06; "Resumen" también lo ve un supervisor que no es `ADMIN` (`canViewFullReports`). Las constantes `FLOOR_READ_ROLES`, `FLOOR_ORDER_ROLES` y `FLOOR_DELIVER_ROLES` de `floor-console.tsx` sí conservan `KITCHEN` | Nota de superación en doc 14 |
| 19 y 03 | El participante de split no usa `options[]`, el selector de pasarela ni el redirect de Transbank (tabla de la vista general y referencias a un "Gap conocido" en el doc 19; último punto de "Ya resuelto" del doc 03) | `split-payment.tsx` usa `participant.options`, `PaymentMethodOptions`, `setPaymentRedirectReturnPath` y el form-POST de Transbank; el propio doc 19 lo da por resuelto el 2026-10-06 | Nota de superación en docs 19 y 03 |
| 20 | `refreshSession()` de `use-admin-session.ts` comparte `inFlightRefresh` | El mecanismo vive en `session-manager.ts` (`refreshStoredSession`) y lo usa también `apiRequest` | Nota de superación en doc 20 |

## Pendientes y deuda conocida

- Las claves `["session","me",accessToken]`, `["print-device","me",token]` y `["admin","setup-checklist",token,...]` aún llevan un token (C.7).
- `terminal-charge-panel.tsx` duplica `newIdempotencyKey()` con un `newKey()` local y trae su propio `useErrorText()`, que lee el código de `error.details` a mano (sin `getApiErrorCode`) y mapea una lista fija de códigos a `CardTerminals.errors` antes de caer en `apiErrorMessage`.
- `use-push-registration.ts` conserva dos `console.log`: el del token FCM (solo fuera de producción, junto con un toast que lo muestra) y el de cada notificación recibida (siempre). Son los dos avisos `no-console` que quedan en el repositorio.
- Los pagos del comensal con tarjeta o redirección no usan `Idempotency-Key` (C.3).
- Hay importaciones entre widgets que el doc 06 pide evitar: `admin-activity` y `admin-card-terminals` usan `SectionCard` de `admin-printing/ui/printing-shared`, y `tax-invoicing` y `qr-receipt` usan utilidades de `reports/ui` (`formatReportDateTime`, `downloadBlob`). Son candidatos a pasar a `shared`.
- Hay `<main>` sin `id="main-content"`: `app/error.tsx`, `app/global-error.tsx`, `[locale]/not-found.tsx` y `widgets/qr-receipt/ui/qr-receipt.tsx`.
- Quedan usos de la paleta cruda de Tailwind (A.6). Según el reporte de accesibilidad de la auditoría, también quedan patrones `sm:min-h-0` que reducen el área táctil en pantallas anchas, y algunos textos auxiliares de 12 px en pagos y QR no se subieron.
- Las descargas con `fetchOk` (CSV y PDF) no reciben la renovación por 401.
- La CSP sigue en modo `Report-Only`: pasarla a modo bloqueante requiere antes un ciclo de observación (flujos de Mercado Pago, `/pago/retorno`, vista previa de impresión y WebView de Android).
- Según los reportes de la auditoría, quedan sin resolver: mostrar etiquetas dietarias también en las hojas de pedido del staff, deshacer al deshabilitar una mesa, y que el comensal vea una solicitud de asistencia pendiente tras recargar.
- Quedan claves de mensajes sin uso en `messages/es.json` y `messages/en.json`; por ejemplo `RestaurantsDirectory.registerSuccess` y `RestaurantDetail.confirmAction` no tienen ninguna referencia en `src/`. Según los reportes de la auditoría, la herramienta de i18n que se usó no borraba claves. Una clave huérfana se elimina en ambos archivos.
- El tipo `BillStatus` (`src/shared/types/billing.ts`) sigue siendo `"OPEN" | "PAID"`; según el reporte de la auditoría de sala, el backend también devuelve `PARTIALLY_PAID`.

## Verificación

- Cada afirmación se contrastó con el código de `master` en el merge `r2-ui-contracts` (`0582d1d`): archivos, props, constantes, rutas, endpoints y claves de mensajes se leyeron en el repositorio antes de escribirse.
- Paridad de textos: `messages/es.json` y `messages/en.json` tienen 3407 claves en 55 namespaces y los conjuntos son idénticos (comprobado con el comando de B.4). `ApiErrors.codes` tiene 80 entradas.
- La distribución de namespaces por área (B.2) se calculó cruzando los nombres de primer nivel de `messages/es.json` con las listas de `src/i18n/area-messages.tsx`; todas las listas `include` nombran namespaces que existen y ninguno queda fuera de todas las áreas.
- No se ejecutaron `next build`, `next dev` ni `tsc` al redactar este documento; el trabajo fue de lectura de código más el comando de paridad. La verificación de calidad de los cambios de la auditoría (ESLint, `tsc` y `next build`) la hicieron las unidades al integrarse.

### Lo que no se pudo verificar en el repositorio

- Dónde se definen `--safe-area-inset-top`, `--safe-area-inset-bottom`, `--safe-area-inset-left` y `--safe-area-inset-right`: `globals.css` los usa como respaldo de `env(safe-area-inset-*)`, pero ningún archivo del repositorio los define; se asume que los inyecta el contenedor nativo.
- Quién despacha el evento `sazono:android-back` y si el contenedor nativo incluye el plugin `@capacitor/app`: el hook de E.14 los espera, pero ambos viven fuera de este repositorio. Según el reporte de la ronda 2, en una ruta raíz el hook no consume el evento y la app nativa debe minimizarse.
- La duración del access token (8 h según el doc 02, 1 h según el doc 20): la fija el backend con `JWT_ACCESS_TOKEN_EXPIRES_IN`, y el valor real depende de cada despliegue (en el repositorio del backend, `.env.example` usa `8h` y `validate-environment.ts` declara `15m` como valor por defecto). La UI no asume ninguna duración: programa el refresh según `expiresAt` o el `exp` del JWT.
- Que los conjuntos de roles de `floor-console.tsx` coincidan con los del backend: son una copia local y la fuente de verdad es el backend.
- La configuración real de Vercel (valores y entornos): lo escrito en G sale de `.env.example` y del código.
- Los contratos del backend citados en E (forma de las respuestas, códigos, campos como `activeTerminalChargeId`, `billLabel`, `dailyLimit` o `dietaryTags`): se documenta lo que la UI envía y espera; el detalle está en la documentación del backend.
- El resultado visual en dispositivos reales (WebView de Android, teclado en pantalla, Android 14 y 15): los reportes de la auditoría lo listan como pendiente.

## Ronda 5: canal en vivo y campana de avisos

- Nuevo feature `src/features/staff-alerts` (`model/use-branch-pulse.ts`, `model/pulse-topics.ts`, `model/use-staff-alerts.ts`, `model/alerts-open-request.ts`, `ui/alerts-bell.tsx`, `ui/alert-composer.tsx`, `ui/alert-list.tsx`), con cliente `shared/api/staff-alerts-api.ts` y tipos `shared/types/staff-alerts.ts`. Textos en el namespace `StaffAlerts`.
- La espera larga del canal pasa por la rama de GET normal del proxy (timeout de 60 s); `route.ts` no cambia. Ver doc 16 para la matriz de invalidación y el kill switch.
