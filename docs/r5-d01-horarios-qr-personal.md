# D01: horarios de atención y ventanas por categoría (QR y hoja del personal)

Este documento cubre la parte del comensal y del personal. El editor de horario del admin y el diálogo de ventana por categoría están en el documento de la unidad de administración.

## Qué ve el comensal (`/qr`)

- La carta QR trae `qrOrderingEnabled` EFECTIVO (falso si el interruptor manual está apagado o si hay horario y ahora está fuera de horario), más `orderingClosedReason` (`MANUAL` o `OUTSIDE_HOURS`), `nextOpenAt`, `timeZone`, `hasSchedule` y `hiddenCategories`.
- Con `OUTSIDE_HOURS` y `nextOpenAt` el aviso dice cuándo se vuelve a pedir ("hoy a las 18:00", "mañana a las 08:00", "el lunes a las 08:00"). El texto se arma con `describeWhen` (`src/shared/lib/schedule-when.ts`) y el hook `useScheduleWhenLabel`, comparando días en la zona horaria del servidor. Sin `nextOpenAt` se usa el aviso sin fecha; con `MANUAL` el aviso actual.
- La carta completa queda en modo lectura. La barra del carrito y la hoja del carrito no se montan con la sucursal cerrada; el carrito sigue en el almacenamiento local y reaparece al abrir. Si la hoja estaba abierta cuando llega el cierre, se cierra con un aviso.
- `hiddenCategories` se muestra como tarjeta "Disponible más tarde". Si no queda ninguna categoría visible se muestra el estado vacío por horario en lugar de "La carta está en pausa".
- Con `hasSchedule` la carta se refresca cada 60 s; sin él, cada 5 min como antes.
- Al enviar, `QR_ORDERING_CLOSED` e `ITEM_OUT_OF_SCHEDULE` muestran su mensaje (no el genérico de carta cambiada), cierran el diálogo de confirmación y refrescan la carta; `QR_ORDERING_CLOSED` además cierra la hoja del carrito. `reconcileCart` retira del carrito lo que salió de la carta.
- El proxy de Next cachea la carta QR anónima (`s-maxage=30`, `stale-while-revalidate=60`): en producción el estado puede verse con hasta 90 s de retraso. El servidor valida exacto al crear el pedido.

## Hoja de nuevo pedido del personal

- `GET /menus/published` ya filtra las categorías fuera de ventana. Bajo el buscador, `scheduleHidden` se lista como "Fuera de horario: Desayuno (sáb 07:00)" usando `useFormatter` con la zona del servidor.
- `publishedMenuOptions` refresca cada 60 s solo si `hasSchedule` es verdadero.
- Si la carta refrescada ya no contiene un ítem del carrito (o del borrador restaurado), se quita del pedido con un aviso. Esto solo ocurre con `hasSchedule === true`: nunca se poda con datos indefinidos o de un backend antiguo.
- `ITEM_OUT_OF_SCHEDULE` al enviar muestra el mensaje, reinicia la clave de idempotencia e invalida la carta publicada sin cerrar la hoja.

## Compatibilidad hacia atrás

Todos los campos nuevos son opcionales. Con un backend antiguo (sin campos) la UI se comporta como antes: sin poda, sin tarjeta, refresco de 5 min.
