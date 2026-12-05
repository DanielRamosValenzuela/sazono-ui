# C096: convergencia del sistema de diseño

Tarjetas, alertas y estados vacíos compartidos en toda la interfaz.

## Componentes

- `Card` (`src/components/ui/card.tsx`): la variante `plain` reproduce exactamente la tarjeta artesanal (`rounded-3xl border border-border/70 bg-card shadow-sm`) sin el layout por defecto (flex, gap, padding vertical, `overflow-hidden`). La prop `as` acepta `div`, `section` y `article`. Las variantes `default` y `hero` no cambian.
- `InlineAlert` (`src/shared/ui/inline-alert.tsx`): cajas de error y aviso con borde y fondo por tono (`danger`, `warning`, `info`, `success`). El radio, el padding y el tamaño de texto propios de cada pantalla se conservan en `className`; si la caja original no fijaba color de texto, se añade `text-foreground` para que el contenido no herede el color del tono.
- `EmptyState` (`src/shared/ui/empty-state.tsx`): estados vacíos con borde discontinuo. Acepta `style` para los gráficos de altura fija.

## Cómo migrar

- Una caja con `rounded-3xl border border-border/70 bg-card shadow-sm` (en cualquier orden) pasa a `<Card variant="plain" as="section" className="...extras">`.
- Una caja con `role="alert"` o `role="status"` y borde `destructive` o `amber` pasa a `<InlineAlert tone="danger|warning" className="...extras">`.
- Los radios arbitrarios `rounded-[Npx]` se sustituyen por el token equivalente (`rounded-md` 4 px, `rounded-2xl` 16 px, `rounded-3xl` 24 px, `rounded-4xl` 32 px) solo cuando coincide a 1 px; el resto queda como está.

## Fuera de alcance

`src/components/ui`, la portada (`src/views/home`), el tablero de cocina (`src/widgets/kitchen-board`) y las plantillas de impresión y comprobantes.
