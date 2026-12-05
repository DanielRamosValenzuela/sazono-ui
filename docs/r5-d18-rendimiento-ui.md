# Rendimiento de la interfaz: mensajes por ruta

## Qué hace

Las áreas `/staff` y `/admin` ya no mandan el diccionario completo de textos en el documento inicial. Cada pantalla recibe solo los grupos de mensajes que su código usa.

- `src/i18n/route-messages.tsx` (componente servidor `RouteMessages`) elige las rutas de mensajes de una entrada del mapa `src/i18n/route-namespaces.json`.
- `src/i18n/merge-messages-provider.tsx` (cliente) fusiona en profundidad esos mensajes con los del proveedor padre. La capa base (`AppError`, `Shared`, `ApiErrors`, `NotFound`) la aporta el layout raíz con `AreaIntlProvider area="base"` y se conserva.
- `src/i18n/message-paths.ts` contiene `pickMessages` y `mergeMessages`, funciones puras.
- Cada `layout.tsx` y cada `page.tsx` bajo `staff` y `admin` contiene exactamente un `<RouteMessages entry="...">`. Las entradas son `layout/staff`, `layout/admin` y `page/<ruta>` (por ejemplo `page/staff/caja` o `page/admin/restaurants/[restaurantId]`).
- Una ruta de mensajes puede ser un grupo completo (`Reports`) o un subgrupo con puntos (`Reports.methods`, `ConfirmActions.staff.staff-logout`). Una ruta declarada `D` cubre un uso `L` si `L === D` o `L` empieza con `D.`.
- Las áreas públicas, login y diner siguen con `AreaIntlProvider` y listas `include`.

## El verificador

`node scripts/check-route-messages.mjs` (también `npm run check:messages`) corre como primer paso de `npm run build` y sale con 1 si algo falla:

- cada `useTranslations` debe recibir un literal de texto; no se permite alias de `useTranslations` ni `useMessages` fuera de `src/i18n`;
- la clausura de imports del layout raíz debe quedar cubierta por la capa base;
- la clausura de cada layout y de cada page debe quedar cubierta por la capa base, el layout y la entrada de la página;
- cada layout y page debe tener su `RouteMessages` con la entrada que corresponde a su ruta;
- toda ruta declarada debe existir en `messages/es.json` y `messages/en.json` con las mismas hojas, y todo literal usado debe existir en ambos catálogos.

Cuando falla por una ruta no declarada: `node scripts/check-route-messages.mjs --write` regenera `src/i18n/route-namespaces.json` desde la clausura estática de imports y hay que revisar el diff. El modo `--write` es idempotente. La clausura pasa por archivos barril, así que puede declarar de más, nunca de menos.

## Reglas

- Una página nueva bajo `staff` o `admin` debe envolverse con `RouteMessages` y su entrada se agrega con `--write`.
- Si se borran claves del catálogo (limpieza de claves huérfanas), ejecutar la limpieza antes de `--write` y de la verificación final.
- Revertir: `git revert` de la unidad devuelve los proveedores por área completos.
- Vercel: el Build Command debe estar vacío o ser `npm run build` para que el verificador corra en cada despliegue.
