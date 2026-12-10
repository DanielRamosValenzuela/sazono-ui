# R7: ayuda dentro de la app y guías

Infraestructura de ayuda: centro de ayuda público en `/ayuda`, lanzador «?» en el encabezado de `/admin` y `/staff`, avisos «i» (`InfoTip`) y recorridos guiados con driver.js. Este documento describe la arquitectura y cómo agregar artículos, recorridos y avisos. El contenido de los artículos vive en `src/features/help/content` y lo escribe otra persona; aquí solo está el cómo.

## Principios

- **La ayuda se pide, no se empuja.** Nada se abre solo. Ningún recorrido arranca por su cuenta, y menos para mesero, cocina, barra o caja: un toque mal dado sobre una capa de recorrido cuesta un pedido en pleno servicio. Un recorrido solo empieza cuando la persona toca «Hacer el recorrido de esta pantalla» en el panel de ayuda.
- **El texto de los artículos nunca va en `messages/*.json`.** Los mensajes viajan incrustados en el HTML de cada ruta y están presupuestados. Los artículos son módulos TypeScript que se cargan bajo demanda (un chunk por paquete e idioma).
- **El estado de «visto» es por usuario**, no por dispositivo: en una tablet compartida con PIN, lo que una persona descartó no debe aplicarse a la siguiente.
- **Los términos siguen `docs/glosario.md`**: pedido, comanda, cuenta, Mesa virtual #N, mesero, cajero, etc. Nunca «garzón», «orden» ni «mostrador».
- Sin dependencias pesadas: solo `driver.js` (MIT, 0 dependencias) y solo detrás de `lazy-tour.ts`.

## Mapa de piezas

| Pieza | Archivo |
| --- | --- |
| Tipos del contenido (`HelpArticle`, audiencias, categorías, paquetes) | `src/features/help/model/types.ts` |
| Audiencias según la sesión | `src/features/help/model/audience.ts` |
| Buscador (sin librería) y agrupación por categoría | `src/features/help/model/search.ts` |
| Carga del contenido por paquete e idioma | `src/features/help/model/content-loader.ts` |
| Ayuda de «esta pantalla» (rutas) | `src/features/help/model/contextual.ts` |
| Estado por usuario (visto, recorrido hecho) | `src/features/help/model/help-state.ts` |
| Parámetros de URL de `/ayuda` y enlace de vuelta | `src/features/help/model/help-url.ts` |
| Recorridos: tipos, registro y pasos | `model/tour-types.ts`, `model/tour-registry.ts`, `model/tour-steps.ts` |
| Motor de recorridos (única entrada a driver.js) | `src/features/help/ui/lazy-tour.ts` y `ui/tour.css` |
| Lanzador del encabezado (~0,6 KB) | `src/features/help/ui/help-launcher.tsx` |
| Frontera de carga diferida del panel | `src/features/help/ui/lazy-help-panel.ts` |
| Panel (popover en escritorio, hoja inferior en táctil) | `src/features/help/ui/help-panel.tsx` |
| Página `/ayuda` | `src/app/[locale]/ayuda/page.tsx` y `src/widgets/help-center` |
| Aviso «i» reutilizable | `src/shared/ui/info-tip.tsx` |
| Contacto de soporte (compartido con `SupportHelp`); `toSupportHref(contact, message?)` y `getSupportHref(message?)` agregan el mensaje prellenado | `src/shared/lib/support-contact.ts` |
| Datos del mensaje prellenado (puro) y su hook | `src/features/help/model/support-context.ts` y `use-support-href.ts` |
| Pruebas | `*.test.ts` junto a cada pieza y `e2e/help.spec.ts` |

## Audiencias

`deriveAudiences(user)` devuelve la lista de audiencias de la sesión:

| Sesión | Audiencias |
| --- | --- |
| Sin sesión | `diner` |
| `branchRoles` con ADMIN, SUPERVISOR, WAITER, CASHIER | `admin`, `supervisor`, `waiter`, `cashier` |
| KITCHEN y BAR | las dos van a `kitchen` |
| Varios roles (en una o varias sucursales) | la unión de todos |
| Dueño sin sucursales | `admin` |
| Staff sin roles ni dueño | `diner` |
| `profileType = platform_admin` con `platformRole` OWNER (o sin él) | `platform`, `support` |
| `platformRole` SUPPORT | `support` |

`platformRole?: "OWNER" | "SUPPORT"` es un campo opcional nuevo de `AuthenticatedProfile` (`src/shared/types/auth.ts`); el backend lo devuelve en `/auth/me`. Una cuenta de soporte solo tiene la audiencia `support`: no ve los artículos que son solo de `platform` (facturación, equipo de plataforma, registrar restaurantes, cambiar ajustes, historial de sesiones).

En `/ayuda` cualquiera puede cambiar entre las pestañas Comensal, Mesero, Cocina y barra, Caja, Supervisor y Administrador. Las pestañas Plataforma y Soporte solo existen para sesiones de plataforma que tengan esa audiencia. La pestaña inicial es la audiencia más alta de la sesión (plataforma, soporte, administrador, supervisor, caja, mesero, cocina, comensal). Es una comodidad, no un control de acceso: los paquetes son chunks estáticos, así que **no escribas secretos ni datos internos sensibles en los artículos**, ni siquiera en el paquete `platform`.

## Contenido

Un artículo es un `HelpArticle` (ver `types.ts`). Los artículos viven en `src/features/help/content/{es,en}/<paquete>.ts` y cada archivo exporta por defecto un `HelpArticle[]`. Los paquetes y las audiencias que sirven están en `HELP_PACKS` y `HELP_PACK_AUDIENCES`:

| Paquete | Audiencias |
| --- | --- |
| `diner` | comensal |
| `waiter`, `kitchen`, `cashier`, `supervisor` | el rol del mismo nombre |
| `admin-setup`, `admin-operations`, `admin-payments` | administrador |
| `platform` | plataforma y soporte |
| `troubleshooting` | todas |

`loadHelpArticles(locale, audiences)` hace un `import()` literal por paquete e idioma (para que el empaquetador los separe), carga solo los paquetes cuyas audiencias se cruzan con las pedidas y filtra los artículos por su propia lista `audience`. Los paquetes se guardan en memoria; si un chunk falla, se reintenta en la siguiente petición.

### Cómo agregar un artículo

1. Elige el paquete (el de la audiencia, o `troubleshooting` si es «algo falla»).
2. Agrega el artículo en **los dos** idiomas, con el mismo `id`. El `id` empieza por el id del paquete y un punto: `waiter.close-bill`.
3. `audience` debe estar contenida en las audiencias del paquete. Si no, el artículo nunca se carga para esa audiencia.
4. `category` es una de `HELP_CATEGORIES`; sus etiquetas están en `Help.categories`.
5. `body` es una lista de bloques: `p`, `steps` (pasos numerados), `list`, `tip`, `warning` y `link`.
6. `routes` (opcional) declara en qué pantallas aparece como «Ayuda para esta pantalla». Son rutas sin idioma:
   - `/admin/billing`: coincidencia exacta.
   - `/admin/restaurants/[restaurantId]`: `[x]` acepta cualquier segmento.
   - `/staff/*`: esa ruta y todo lo que cuelga de ella (una coincidencia exacta siempre va antes que una de prefijo).
7. `related` lista ids del mismo paquete. `keywords` agrega las palabras que usa la gente, no las del producto («impresora», «no sale la comanda»).
8. Corre `npx vitest run src/features/help`.

Reglas de redacción para el personal: 1 a 3 pasos, menos de unas 40 palabras por tarjeta, verbo de acción primero. Texto plano:

- Sin encabezados markdown (`#`) ni URLs sueltas dentro del texto. Un enlace es un bloque `link` con `href` que empieza por `/` (ruta interna) o `https://`.
- Escribe a partir de preguntas reales, con las palabras de quien las hace.

### Contenido para soporte (`platform.ts`)

El paquete `platform` sirve a `platform` y `support`; cada artículo declara cuál ve. Lo que soporte puede leer hoy: `platform.roles`, `platform.find-restaurant`, `platform.view-as-restaurant`, `platform.leads-triage`, `platform.restaurant-status` (con las instrucciones de propietario separadas y un aviso de que soporte no reactiva), `platform.settings-precedence`, `platform.settings-list`, `platform.staff-app-min-version` (los tres con el texto de lectura), `platform.system-status`, `platform.system-status-security` y dos guías nuevas:

- `platform.support-triage` («Atender una llamada: por dónde empezar»): una lista de síntoma a lugar (no entra, no llega el correo, no imprime, no cobra, boletas, la app pide actualizar, restaurante desactivado, caja que no cuadra), con qué mirar en el detalle o en «Ver como» y qué botón le toca pulsar al administrador del restaurante. Trae dos avisos que no se deben quitar: **comprobar a quien llama antes de dar correos, RUT, comisión o el estado de bloqueo de una cuenta** (devolver la llamada a un número que ya se tenga o escribir al correo de la tarjeta de la persona, nunca a los datos que dicta quien llama; sin comprobar, explicar solo pasos generales) y **qué nunca pedir** (contraseñas, PIN, códigos de emparejamiento, el enlace del correo de recuperación, fotos de un QR, compartir pantalla). Aparece como ayuda contextual en `/admin`, `/admin/restaurants` y `/admin/restaurants/[id]`.
- `platform.support-escalate` («Qué ve soporte y cómo escalar a un propietario»): qué ve soporte, qué solo hace un propietario, qué hace el administrador del restaurante y la lista de lo que hay que llevar al escalar (restaurante y slug, sucursal, pantalla, fecha y hora, código de error, lo ya revisado, qué necesita, cómo se verificó a quien llamó). Sin rutas propias: se llega por búsqueda y por «relacionados».
- `platform.emergency-access-reset` («Restablecer el acceso de una persona de un restaurante (emergencia)», solo `platform`): cuándo y cómo usar «Restablecer acceso» (ver `docs/r7-reinicio-de-acceso-de-emergencia-ui.md`). La triaje y la de escalamiento dicen que un acceso de administrador perdido **se escala** a un propietario y que este comprueba la identidad por un canal ya conocido; **no enlazan** a esta guía porque soporte no la ve.

Reglas para tocar este contenido:

- `related` se resuelve contra todo el paquete, **no** contra la audiencia. Un artículo visible para soporte no debe enlazar a uno solo de propietarios (por eso `platform.restaurant-status` y los de ajustes ya no apuntan a `billing-statements` ni a `change-setting`).
- Si cambia una etiqueta de la pantalla que un artículo cita entre «», el artículo y el recorrido deben cambiar con ella (el buscador de restaurantes y el de leads cambiaron al ampliar la búsqueda).
- `support-help.test.ts` fija qué artículos ve soporte y cuáles no, y que la guía de triaje conserve sus dos avisos y la de escalamiento su lista y el enlace a la de triaje, en es y en.

### Mensaje prellenado al contactar a soporte

El botón «Contactar a soporte» del panel «?» y del menú lateral (`SupportHelp`) abre el contacto configurado (`NEXT_PUBLIC_SUPPORT_CONTACT`) con un mensaje que ya trae el restaurante (slug), la sucursal activa, la pantalla (ruta sin parámetros), el idioma y la versión de la app (`supportMessageParams` en `support-context.ts`; un dato que falta se imprime «—»). Un contacto `mailto:` recibe `?body=`, `wa.me` recibe `?text=` y un enlace https cualquiera queda igual. Nunca lleva correos, ids, tokens ni códigos de error. La página pública `/ayuda` (sin sesión) no lo prellena. El texto es `AdminShell.supportMessage` (es y en), que viaja con `layout/admin` y `layout/staff`. El artículo `troubleshooting.who-to-contact` explica qué completar a mano.

### Prueba de integridad del contenido

`src/features/help/model/content-integrity.test.ts` recorre todos los paquetes en es y en. Para cada paquete exige:

- Los conjuntos de ids de es y en son idénticos.
- Los ids no se repiten entre paquetes y empiezan por `<paquete>.`.
- `audience` válida y contenida en las del paquete; `category` válida.
- `title`, `summary` y `body` no vacíos, con bloques bien formados.
- `related` apunta a ids existentes del mismo paquete (y no a sí mismo).
- `routes` empiezan por `/`, sin idioma, `?` ni `#`.
- Sin encabezados markdown ni URLs crudas en el texto; los `link` solo con `/` o `https://`.

Con los paquetes vacíos pasa. La misma prueba comprueba el validador con contenido roto a propósito.

## Buscador

`searchArticles(articles, query)`: normaliza con NFD (sin tildes), minúsculas y separa en palabras. Todas las palabras tienen que aparecer en algún campo (Y), y cada una puntúa por su mejor campo: título (10 si es inicio de palabra, 6 si está dentro), palabras clave (7 y 4), resumen (4 y 2), texto (1,5 y 1). Una frase exacta dentro del título suma 6. Los empates conservan el orden del contenido. Con unos 100 artículos por audiencia no hace falta librería; si pasa de unos 150, considerar MiniSearch.

## Centro de ayuda (`/ayuda`)

- Ruta pública, sin sesión obligatoria, con `AreaIntlProvider area="help"` (`AppError`, `Shared`, `Help`) y `noindex`. Funciona dentro de la app Capacitor: es una ruta más del mismo origen.
- La página es una isla de cliente: la sesión vive en `localStorage` o en el almacén seguro nativo (no hay cookies), así que la audiencia se resuelve en el navegador. Mientras la sesión no se ha hidratado se muestra un esqueleto.
- Parámetros de la URL (todos opcionales):

| Parámetro | Uso |
| --- | --- |
| `q` | texto de búsqueda (se actualiza al escribir con una pausa y al enviar) |
| `a` | id de un artículo (enlace directo) |
| `audience` | pestaña inicial |
| `back` | ruta de vuelta; solo se aceptan `/qr`, `/r/…`, `/admin`, `/staff` e `/ingresar` |

- La navegación dentro de la página usa `history.pushState`/`replaceState` (Next los integra con `useSearchParams`), así que no hace viajes al servidor.
- Listado: categorías con preguntas en `<details name="…">` nativos (teclado, sin JS extra, un solo abierto por categoría). El enlace «Abrir esta guía» lleva a la vista de una guía (`?a=`), con guías relacionadas.
- Sin resultados o sin contenido: estado vacío con enlace para contactar a soporte (`NEXT_PUBLIC_SUPPORT_CONTACT`, misma lógica que `SupportHelp`; si no está configurado se pide ayuda a quien administra el restaurante).
- Enlace de vuelta: usa `back` si viene; si no, `/` sin sesión, `/admin` para plataforma o dueño sin sucursales y `/staff` para el resto.
- Enlaces hacia la ayuda: pantalla de ingreso de restaurante, pantalla de ingreso de plataforma y pie de la carta QR del comensal. La carta QR vuelve a la carta con `back=/qr?table=…`, así la persona no pierde su mesa.

## Lanzador y panel

- El botón «?» (`HelpLauncher`) está en el encabezado de `AdminShell`, justo después de la campana de alertas, en el mismo lugar en todas las pantallas (WCAG 3.2.6). Mide 44 px y no es un botón flotante: un FAB taparía la pantalla de cocina y la de caja.
- Costo en el shell: solo el botón y la frontera `React.lazy` con `Suspense`. El panel (`help-panel.tsx`), el contenido y driver.js se cargan al abrir. `check-route-bundles.mjs` prohíbe importar `help-panel` de forma estática fuera de `lazy-help-panel.ts`.
- El panel es un `Popover` de Base UI en escritorio y la `BottomSheet` compartida con puntero táctil (`pointer: coarse`). Contiene: buscador (envía a `/ayuda?q=`), «Ayuda para esta pantalla» (artículos con `routes` que coinciden con la ruta, máximo 4, cargados al abrir), «Hacer el recorrido de esta pantalla» (solo si hay un recorrido registrado para la ruta y la audiencia), enlace al centro de ayuda y contacto de soporte.
- Los textos del panel están en el espacio `HelpPanel`, declarado en `layout/admin` y `layout/staff` de `route-namespaces.json`. Cada clave nueva aquí viaja en el HTML de todas las pantallas de admin y staff: mantenerlo mínimo.
- El enlace «Contactar a soporte» del menú lateral (`SupportHelp`) cambió su texto de «Ayuda» a «Contactar a soporte» para no confundirlo con el «?».

## Aviso «i» (`InfoTip`)

`src/shared/ui/info-tip.tsx`: botón «i» que abre un popover al tocar o al pulsar Enter o Espacio, y se cierra con Escape o tocando fuera. No depende de hover. 24 px en puntero fino y 44 px con `pointer-coarse`. Usa solo tokens (`bg-popover`, `text-popover-foreground`, `border-border`), así que sigue el modo oscuro.

```tsx
<InfoTip label={t("tipHelpLabel")}>{t("tipHelpText")}</InfoTip>
```

Reglas:

- **No llama a `useTranslations`.** El `label` (nombre accesible del botón) y el texto llegan por props, desde el espacio de mensajes de la pantalla que lo usa. Así no se arrastra un espacio de nombres nuevo a las rutas que lo importan (`check-route-messages` los contaría).
- Máximo dos frases y unos 5 por pantalla. Para cosas no obvias (impuestos, propinas, modos de cobro, ruteo de impresión). Nada imprescindible va dentro: lo necesario para completar la tarea va a la vista.
- Para más detalle, un enlace al artículo (`/ayuda?a=<id>`) dentro del texto.

### `LazyInfoTip`: el mismo aviso sin pagar el popover en la ruta

El popover de Base UI y Floating UI pesan unos 18 KB gzip: importar `InfoTip` de forma estática los suma a la primera carga de la ruta (y `/admin/settings`, `/admin/system` y `/admin/leads` tienen presupuesto). `src/shared/ui/lazy-info-tip.tsx` exporta `LazyInfoTip`, con las mismas props:

- Pinta de inmediato un botón idéntico al del `InfoTip` (las clases salen de `info-tip-trigger.ts`, que no importa Base UI).
- Pasar el puntero por encima o enfocarlo solo precarga el chunk. El primer toque lo carga y monta el `InfoTip` real con `defaultOpen`, así que basta un toque. Sin conexión no pasa nada: el botón queda como estaba y se puede volver a tocar.
- `info-tip.tsx` solo se importa con `import()` desde ahí. Usa `LazyInfoTip` en pantallas con presupuesto de peso; `InfoTip` directo cuesta lo mismo que el popover.
- Con teclado: Tab enfoca el botón (precarga), Enter lo abre y el foco pasa al popover por el comportamiento por defecto de Base UI; Escape lo cierra y devuelve el foco al botón. Está revisado contra el código de Base UI 1.6 y por pruebas de marcado, pero no en un navegador real: conviene probarlo con teclado y con un lector de pantalla.

## Recorridos guiados (driver.js)

driver.js 1.14 (MIT, sin dependencias, ~15 KB gzip) se importa **solo** desde `src/features/help/ui/lazy-tour.ts` (`import()` de la librería, de su CSS y de `tour.css`). `check-route-bundles.mjs` falla si otro archivo lo importa de forma estática (`import type` está permitido).

Modelo:

```ts
interface HelpTour {
  id: string;
  audience: HelpAudience;
  route: string;
  steps: { target: string; title: string; description: string }[];
}
```

`target` es el valor de un atributo `data-tour="…"` (solo letras, números, `-` y `_`). Los pasos cuyo anclaje no está en pantalla se omiten; si no queda ninguno, `startTour` devuelve `"unavailable"` y el panel avisa.

### Cómo agregar un recorrido

1. Pone `data-tour="menu-add"` (u otro nombre) en los elementos de la pantalla. Los anclajes no se renombran sin actualizar el recorrido.
2. Crea el contenido en los dos idiomas, en `src/features/help/content/tours/{es,en}/<id>.ts`, exportando por defecto un `HelpTour`. De 3 a 4 pasos como máximo; título corto y descripción de una o dos frases.
3. Registra la entrada en el arreglo de `src/features/help/model/tour-registry.ts` (hoy vacío) con un `load` que importa por literal cada idioma:

```ts
{
  id: "menu-studio",
  audience: "admin",
  route: "/staff/menu",
  load: (locale) =>
    locale === "en"
      ? import("../content/tours/en/menu-studio").then((module) => module.default)
      : import("../content/tours/es/menu-studio").then((module) => module.default),
}
```

4. Opcional: un artículo puede apuntar al recorrido con `tour: "menu-studio"`.

El motor respeta `prefers-reduced-motion` (sin animación ni scroll suave), muestra «n de total», trae «Siguiente», «Anterior», «Listo», una × para cerrar y un botón «Omitir recorrido» visibles y traducidos (espacio `HelpPanel.tour`), y se cierra con Escape. Al terminar guarda `completed` (último paso) o `skipped` (cualquier otro cierre) por usuario. `tour.css` adapta el popover a los tokens del tema (claro y oscuro) y a 44 px en táctil.

### Recorridos de plataforma

| Recorrido | Rutas | Audiencias | Anclajes (`data-tour`) |
| --- | --- | --- | --- |
| `platform-restaurants` | `/admin/restaurants` y `/admin` | `platform` y `support` | `restaurants-filters` (búsqueda y pestañas de estado) y `restaurants-list` en `restaurants-directory.tsx`; `platform-stats` y `platform-leads` en `platform-overview.tsx` |
| `platform-settings` | `/admin/settings` | `platform` (soporte ve la pantalla en solo lectura, pero el recorrido enseña a editar, así que no se le ofrece) | `settings-intro` en `platform-settings.tsx`; `settings-source`, `settings-edit` y `settings-history` en `setting-row.tsx` |

- Una misma entrada de contenido sirve a varias rutas y audiencias: el registro tiene una entrada por ruta y audiencia, todas con el mismo `id` y el mismo `load` (así el «hecho» se guarda por recorrido). Los pasos cuyo anclaje no está en la pantalla se omiten: en `/admin/restaurants` se ven los dos primeros pasos y en `/admin` los dos últimos.
- Los anclajes de las filas de Ajustes se repiten en cada fila; driver.js usa el primero.
- «Ver como este restaurante» se explica en el paso de la lista, porque el botón vive en el detalle (`/admin/restaurants/[restaurantId]`), que no tiene recorrido propio. No se construyó un recorrido del detalle (más anclajes que mantener): lo cubren los artículos `platform.find-restaurant`, `platform.support-triage` y `platform.view-as-restaurant`.
- El primer paso del recorrido cita las claves de búsqueda vigentes (nombre, RUT, sucursal, slug y correo completo); si cambia el buscador (`RestaurantsDirectory.searchPlaceholder`), se cambia el texto del paso en `content/tours/{es,en}/platform-restaurants.ts`.
- `src/features/help/model/platform-tours.test.ts` comprueba qué recorrido sale en cada ruta y audiencia, que cada paso tenga su anclaje en el código de los widgets y que es y en tengan los mismos anclajes.

### Recorridos de administrador y personal

Los seis se inician solo desde el panel de ayuda («Hacer el recorrido de esta pantalla»), nunca solos.

| Recorrido | Ruta | Audiencia | Anclajes (`data-tour`) |
| --- | --- | --- | --- |
| `admin-overview` | `/admin` | `admin` | `overview-filters`, `overview-attention`, `overview-links`, `overview-checklist` |
| `admin-team` | `/admin/team` | `admin` | `team-add-form`, `team-login-link`, `team-list` |
| `menu-studio` | `/staff/menu` | `admin` | `menu-versions`, `menu-category-form`, `menu-add-item`, `menu-availability` |
| `floor` | `/staff` | `waiter` | `floor-table`, `floor-filters`, `floor-ready`, `floor-service-view` |
| `kitchen` | `/staff/kitchen` | `kitchen` | `kitchen-board`, `kitchen-hints`, `kitchen-station`, `kitchen-sold-out` |
| `caja` | `/staff/caja` | `cashier` | `caja-session`, `caja-open`, `caja-movement`, `caja-close` |

Pruebas: `admin-tours.test.ts`, `staff-tours.test.ts` y `platform-tours.test.ts` en `src/features/help/model/` (qué recorrido sale en cada ruta y audiencia, anclajes presentes en el código, mismos anclajes en es y en).

### Avisos «i» por pantalla

Todos usan `LazyInfoTip` y el texto vive en el espacio de mensajes de cada pantalla (máximo cinco por pantalla).

- Administrador: Equipo (incluye credenciales del personal), Sucursales, Pagos, Facturación electrónica (listado de documentos), Impresoras (dispositivos y estaciones) y Reportes (filtros y panel).
- Personal: Cocina, Caja, cobro con terminal, descuento en la cuenta, dividir cuenta, cobro de la mesa y tablero de mostrador.
- Plataforma: Ajustes (pantalla y diálogo de edición), Estado del sistema, Leads y Equipo de plataforma (cuentas, sesiones de soporte y creación de cuentas).

Regla de peso: `check-route-bundles.mjs` prohíbe importar `info-tip.tsx` de forma estática fuera de `lazy-info-tip.tsx` (y de sus pruebas). Un `InfoTip` estático sumaba unos 23 KB gzip a seis rutas de admin.

## Estado por usuario

`help-state.ts` guarda cadenas con la clave `sazono.help.<userId>.<clave>`, por ejemplo `tour:menu-studio:v1`. Usa `useSyncExternalStore` con `localStorage` (envuelto en `try/catch`) y, en Capacitor, también el almacén seguro nativo (`native-secure-kv`), que se lee la primera vez que se usa una clave. Sube el sufijo de versión (`:v2`) para volver a mostrar algo.

- Sin `userId` (`null` o `undefined`) no se lee ni se escribe nada. En «Ver como» el estado de ayuda no se escribe, para no marcar como visto lo del usuario observado (ver `r7-ver-como-ui.md`).
- Es estado local del dispositivo. Si los dueños piden verlo en un segundo equipo, el paso siguiente es una tabla en el backend (requiere migración y el OK del dueño).

## Presupuestos y verificadores

- `npm run check:messages`: `Help` solo se usa en `/ayuda` (área `help`); `HelpPanel` está en `layout/admin` y `layout/staff`.
- `npm run check:bundles`: límites estáticos nuevos (`driver.js` y `help-panel`) y la ruta `/[locale]/ayuda` en `scripts/route-budgets.json`.
- Medición al cierre de R7: ver la sección «Medición».

## Medición

Build de producción con Turbopack (JS gzip de primera carga por ruta, de `check-route-bundles.mjs`), con el lanzador y sin él:

| Ruta | Sin lanzador | Con lanzador | Diferencia |
| --- | --- | --- | --- |
| `/staff` | 323,7 KB | 324,5 KB | +0,8 |
| `/staff/menu` | 336,7 KB | 337,5 KB | +0,8 |
| `/staff/kitchen` | 312,8 KB | 313,6 KB | +0,8 |
| `/admin` | 295,8 KB | 296,5 KB | +0,7 |
| `/admin/reports` | 318,1 KB | 319,0 KB | +0,9 |

Cada ruta con el encabezado paga unos 0,8 KB (botón, ícono, frontera lazy y el precargado al pasar el puntero). Los textos del panel (`HelpPanel`) viajan en el HTML de esas rutas, no en el JS.

Se cargan solo al abrir el panel o al pedir un recorrido:

| Pieza | gzip |
| --- | --- |
| Panel, buscador y cargador de contenido | unos 5 KB |
| driver.js | unos 15 KB |
| CSS de driver.js y `tour.css` | unos 2,7 KB |

`/ayuda` pesa 219,8 KB (presupuesto 220, techo 223), por debajo de cualquier ruta de admin o staff. Cada paquete de contenido es un chunk aparte.

Se subió a mano el presupuesto de `/admin/leads` (282 a 286): ya estaba 2,3 KB sobre su base antes del lanzador por cambios de otras rondas, y los 0,7 KB del lanzador lo pasaron del techo. `/admin/settings` y `/admin/system` siguen sin presupuesto (rutas de R6).

Cierre de R7 (build final, `check:bundles --strict` en verde): el JS compartido pasó de 209 a 211 KB (códigos de error nuevos de soporte y ver como en el área base) y las rutas de admin y staff subieron 2 a 5 KB por el lanzador, los avisos «i» y las sesiones de soporte. `/ayuda` quedó en 233 KB (presupuesto 234, techo 237): el centro de ayuda carga los paquetes de varias audiencias y el buscador. Se re-calibraron los presupuestos con `--init` sobre ese build.

## No construido a propósito

Tours automáticos, ayuda emergente al cargar, FAB flotante, «¿Te sirvió?» con tabla en el backend, «Novedades», lista de configuración para el administrador, atajo de teclado `?`, búsqueda con librería, modo demo, y caché sin conexión de `/ayuda` (el service worker solo guarda el shell). Quedan como siguientes pasos y están descritos en el informe de investigación de R7.

## Presupuestos tras las mejoras de soporte

Tras las mejoras de soporte (tarjetas de diagnóstico, estado operativo, historial y comisión en el detalle de restaurante) se volvió a calibrar con `--init`. `/admin/restaurants/[restaurantId]` subió unos 3 KB gzip por la tarjeta de personas con los indicadores de acceso. `/qr/receipt` subió unos 9 KB sin cambios en su código ni en sus dependencias: Turbopack volvió a repartir los módulos de Base UI (botón y utilidades) en un fragmento propio de la ruta, igual que ya hacen `/ayuda`, `/pago/retorno` y las pantallas de ingreso. Es reparto de fragmentos y no código nuevo; queda como punto a revisar si el recibo del comensal se vuelve crítico en redes lentas. `TerminalChargesBlock` se carga de forma diferida (`lazy-dialogs.ts`) y `check-route-bundles.mjs` impide importarlo de forma estática.
