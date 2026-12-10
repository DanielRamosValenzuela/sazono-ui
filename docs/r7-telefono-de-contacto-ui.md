# R7: Teléfono de contacto del restaurante en la UI

El equipo de plataforma guarda un teléfono de contacto por restaurante para devolver una llamada, avisar de una caída o saber quién llama. Decisión del dueño (2026-12-09). El contrato del backend (columna, validación, normalización, búsqueda, historial) está en `docs/64-telefono-de-contacto-del-restaurante.md` del repositorio del backend. Aquí solo se resume lo que la UI usa.

La migración `20261209140000_restaurant_contact_phone` la aplica el dueño. Hasta que esté aplicada en una base, esa base no debe usar el backend nuevo, y la UI tolera que el campo no venga (`contactPhone` es opcional en los tipos y se trata como «No registrado»).

## Quién ve y quién edita

| Rol de plataforma | Detalle del restaurante | Alta y edición |
| --- | --- | --- |
| `OWNER` (super admin) | Ve la tarjeta de contacto y el campo del formulario | Escribe en el alta (`RegisterRestaurantForm`) y en la edición (`PATCH`) |
| `SUPPORT` | Ve la tarjeta de contacto con los enlaces; el formulario sigue en solo lectura (`fieldset disabled`) | No edita; no tiene alta |

El personal del restaurante y los comensales nunca lo ven: la UI solo lo muestra en `/admin/restaurants`, rutas de plataforma.

## Dónde aparece

- **Tarjeta de contacto** (`widgets/platform-dashboard/ui/restaurant-contact-card.tsx`), bajo el encabezado del detalle (`restaurant-detail.tsx`). Con teléfono muestra el número, «Llamar» (`tel:`) y «WhatsApp». Sin teléfono dice «No registrado» y, solo al `OWNER`, la pista «Puedes agregarlo en “Editar restaurante”, más abajo».
- **Formulario de edición** (`restaurant-detail.tsx`): campo opcional «Teléfono de contacto» (`type="tel"`). Vacío al guardar envía `contactPhone: null`, que borra el dato. Un valor inválido muestra el aviso y desactiva «Guardar cambios».
- **Formulario de alta** (`register-restaurant-form.tsx`): mismo campo, opcional. Vacío no envía la clave.
- **Buscador del directorio** (`restaurants-directory.tsx`): sin cambio de código; el backend ya busca por teléfono y los textos `searchLabel`, `searchPlaceholder` y `searchHint` (es y en) lo dicen. El teléfono se busca **completo** (con o sin `+56`, espacios o guiones); un trozo no coincide.
- **Historial «Cambios hechos por Sazono»** (`restaurant-activity-card.tsx`): etiqueta del campo (`activity.fields.contactPhone`). El backend entrega el valor como `"[oculto]"` (la auditoría oculta cualquier clave con `phone`), así que la tarjeta muestra «(oculto)» con `isRedactedValue` y se ve que se puso, cambió o borró, pero no el número.
- **Artículo de ayuda «Atender una llamada»** (`features/help/content/{es,en}/platform.ts`): una frase dice que se puede devolver la llamada al teléfono de contacto de la tarjeta del restaurante cuando existe.

## Enlaces `tel:` y WhatsApp

La tarjeta reutiliza `telUrl` y `whatsappUrl` de `widgets/platform-dashboard/lib/lead-contact.ts` (los mismos de los leads). El backend guarda el número en forma canónica (`+56912345678`, `+14155550132`, o solo dígitos si no parece chileno y no trae `+`), así que:

- `telUrl` marca el valor tal cual (`tel:+56912345678`).
- `whatsappUrl` quita los separadores, el prefijo `00` y agrega `56` a los números chilenos de 9 dígitos sin país. Para alinearlo con el backend, la regla pasó de «9 dígitos que empiezan en 9» a «9 dígitos que empiezan en 2 a 9» (fijos con código de área, como `(2) 2345 6789`), y **nunca** agrega país a un número que ya trae `+` (por ejemplo `+299 123 456`). Esto también aplica a los leads y está cubierto en `lead-contact.test.ts`.
- La tarjeta **no muestra WhatsApp** si el número guardado no empieza con `+` (el backend no inventa país, y un enlace `wa.me` sin país abriría un chat equivocado). El enlace `tel:` sí se muestra.

## Validación en el cliente

`shared/lib/contact-phone.ts` (`isValidContactPhone`, `CONTACT_PHONE_MAX_LENGTH`) refleja la regla del backend: `+` inicial opcional, solo dígitos, espacios, paréntesis y guiones, de 6 a 30 caracteres tras el `+`, y al menos 6 dígitos; vacío es válido (campo opcional). El cliente **no normaliza**: manda el texto recortado y el backend lo guarda en forma canónica. Al guardar, el detalle se vuelve a pedir y el campo muestra el valor canónico. Si el servidor igual responde 400 (`contactPhone debe ser un telefono valido.`), el aviso sale en un toast como cualquier otro error de edición.

## Textos y rutas

- `AdminBootstrap`: `contactPhone`, `contactPhoneHint`, `contactPhoneInvalid` (los usan el alta y la edición; el espacio de nombres ya viaja en `/admin/restaurants` y en el detalle).
- `RestaurantDetail`: `contactPhoneHint` (pista de edición), `contact.*` (tarjeta), `activity.hiddenValue` y `activity.fields.contactPhone`.
- `RestaurantsDirectory`: `searchLabel`, `searchPlaceholder`, `searchHint`.
- No se tocó `route-namespaces.json`: los tres espacios de nombres ya están en ambas rutas.

## Peso en el bundle

La tarjeta y el campo viven en `restaurant-detail.tsx`, que ya era de la ruta del detalle (no es un diálogo pesado, no necesita carga diferida). `/admin/restaurants` suma solo el campo del alta. Sin dependencias nuevas.

## Pruebas

- `shared/lib/contact-phone.test.ts`: validación (acepta lo que acepta el backend, vacío válido, rechaza lo que rechaza).
- `widgets/platform-dashboard/lib/lead-contact.test.ts`: alineación de `whatsappUrl` y `telUrl` con los valores canónicos del backend.
- `widgets/platform-dashboard/ui/restaurant-contact-phone.test.ts`: tarjeta con y sin teléfono (`OWNER` y `SUPPORT`), número extranjero y sin país, detalle con formulario editable y de solo lectura, formulario de alta e historial con valor oculto.
- `restaurants-directory.test.ts`: el buscador menciona el teléfono en es y en.
