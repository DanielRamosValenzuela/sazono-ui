# 23. Glosario de textos (es / en)

Término canónico por concepto para `messages/es.json` y `messages/en.json`. Amplía `docs/glosario.md` (reglas generales). Un concepto, un término; los nombres de las claves no cambian.

## Tabla de términos canónicos

| Concepto | Español | English | No usar |
| --- | --- | --- | --- |
| Lo que pide un cliente o el mesero | pedido | order | "orden" (en es), "comanda" |
| Ficha de trabajo de una estación (pantalla de cocina/barra) | ticket de cocina | kitchen ticket | "orden", "pedido" |
| Ficha impresa por estación | comanda | ticket (printed) / kitchen ticket | "cuenta", "pedido" |
| Documento de cobro de una mesa o mesa virtual | cuenta | bill | "comanda", "tab", "check" |
| Cliente de paso sin mesa física (número 1-999) | Mesa virtual #N | Virtual table #N | "ticket #N", "mostrador" |
| Documento tributario | boleta (electrónica) | receipt (electronic) | "factura", "invoice" |
| Persona atendida en sala, pide o paga por QR | cliente (comensal solo si se cuenta gente o se reparte la cuenta) | guest | "diner" |
| Persona a la que se le devuelve o cobra dinero (reembolsos, descuentos, terminal) | cliente | customer | |
| Persona que atiende en sala | mesero | waiter | "garzón", "mozo", "server" |
| Persona de caja | cajero | cashier | |
| Servidor de Sazono (red, API) | servidor | the server | para el mesero |
| Pestaña del navegador | pestaña | tab | para una cuenta |

## Roles (etiquetas localizadas)

Se leen siempre de `Shared.roles` mediante `useRoleLabel` (`src/shared/lib/role-label.ts`): Administrador / Admin, Supervisor, Cajero / Cashier, Mesero / Waiter, Cocina / Kitchen, Barra / Bar, Administrador de plataforma / Platform admin. Nunca se muestra el enum crudo (`CASHIER`, `WAITER`).

## Mensajes de error

`resolveApiErrorMessage` (`src/shared/lib/api-error-message.ts`) nunca devuelve texto crudo del framework: en `es` pasa el mensaje del backend solo si no parece texto técnico (`Not Found`, `Cannot GET`, `Bad Request`); en `en` y como último recurso usa una frase genérica por clase de estado (`network`, `sessionExpired`, `forbidden`, `notFound`, `conflict`, `tooLarge`, `validation`, `rateLimited`, `server`, `generic`). Los textos de impresión se resuelven con `PrintErrors` y `toPrintErrorCode`; los detalles escritos por el servidor (`failureReason`, `lastError`) se muestran tal cual solo en `es` mediante `useServerDetailText`.

## Cambios aplicados en esta pasada (R5-A2)

- "orden" pasa a "pedido" en Reembolsos, Reportes y Actividad.
- "comandas cerradas" pasa a "cuentas cerradas" en Reportes (la fila de totales cuenta cuentas).
- Mesa virtual: "Ticket #N" pasa a "Mesa virtual #N" en el tablero de mesa virtual y en el pedido de mesa virtual.
- en: "diner" y "customer" (fuera de dinero) pasan a "guest"; "your server" pasa a "your waiter"; "tab" pasa a "bill" en Reportes.
