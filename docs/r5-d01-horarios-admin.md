# R5 D01: horarios de atención y ventanas por categoría (admin)

Partes de administración de la función de horarios. Las partes del comensal (QR) y del personal (hoja de nuevo pedido) viven en la otra unidad de UI de D01.

## Horario de atención por sucursal

- Dónde: Admin > Sucursales > editor de la sucursal > "Pedidos por código QR" > "Horario de atención" (`opening-hours-editor.tsx`).
- Datos: `settings.openingHours` es `null` (sin horario) o una lista de `{day 1..7 (1 = lunes), open, close}` en `HH:mm` de 24 h. Si `close <= open` la franja termina al día siguiente. Máximo 4 franjas por día; los traslapes los valida el servidor (`OPENING_HOURS_*`).
- La hora de cierre es la última hora en que se aceptan pedidos por QR; el interruptor manual de pedidos por QR sigue mandando.
- La hora se etiqueta con `APP_TIME_ZONE` (America/Santiago). La advertencia por día de negocio es informativa (`isCloseAfterBusinessDayStart`).
- Bloqueos locales de Guardar: arreglo vacío, horas incompletas, apertura igual a cierre.
- Guardar envía `openingHours` solo si cambió respecto del valor cargado; definir o cambiar el horario agrega una línea al diálogo de confirmación de cambios riesgosos.

## Ventana por categoría

- Dónde: Carta (estudio) > botón de reloj de cada categoría > `category-availability-dialog.tsx`. Visible solo para cartas no archivadas (el estudio ya es solo ADMIN).
- Datos: `category.availability` es `null` o `{days | null, from | null, until | null}`. Sin días ni horas no se puede guardar. "Quitar horario" muestra un toast con "Deshacer".
- API: `PATCH /menus/categories/:id/availability` con `{availability}` (`menusApi.setCategoryAvailability`).

## Compatibilidad con backend antiguo

La UI detecta la función por la presencia del campo: el editor de horario solo aparece si `branch.settings` trae la clave `openingHours`, y el botón de reloj solo si `category.availability !== undefined`. Con un backend antiguo ambos desaparecen y el guardado de sucursal no envía el campo desconocido.

## Auditoría

Las acciones `BRANCH_OPENING_HOURS_CHANGED` y `MENU_CATEGORY_AVAILABILITY_CHANGED` se listan en el registro de actividad con etiquetas es y en.
