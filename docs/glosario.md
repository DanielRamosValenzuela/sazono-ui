# Glosario de textos de la interfaz

Reglas para escribir y revisar `messages/es.json` y `messages/en.json`. Un término, un significado.

| Concepto | Español | English | Notas |
| --- | --- | --- | --- |
| Lo que pide el comensal o el mesero | pedido | order | No usar "orden" en español. |
| Ficha impresa o en pantalla por estación de cocina o barra | comanda (impresa) / ticket (tablero de cocina) | kitchen ticket | "Comanda" nunca significa cuenta ni pedido. |
| Documento de cobro de una mesa o de una mesa virtual | cuenta | bill | "Cierre por cuenta", "Cuenta #N", "Cuentas abiertas". Promedio: "Ticket promedio" en es, "Average bill" en en. |
| Mesa sin mesa física | Mesa virtual #N | Virtual table #N | No usar "mostrador" ni "ticket #N" para nombrarla. |
| Persona que atiende | mesero | waiter | No usar "garzón". |
| Persona que consume | cliente / comensal | guest | "Cliente" en el sitio comercial puede ser el restaurante que contrata Sazono; en la app se usa "comensal" cuando haga falta distinguir. |
| Servidor de Sazono | servidor | server | En inglés, mensajes al usuario: "the server". |
| Reintentar | Reintentar (botón), Inténtalo de nuevo (frase) | Retry (button), Try again (sentence) | |
| Quitar un elemento | Eliminar (permanente), Quitar (desasociar), Anular (documento financiero) | Delete, Remove, Void | |

## Mensajes de error de la API

Los textos de error de la API se resuelven en `src/shared/lib/api-error-message.ts` con el espacio `ApiErrors` (códigos en `ApiErrors.codes.<CODE>`). El español del backend solo se muestra tal cual en `es` cuando el error no trae un código traducido.

## Plurales

Todo mensaje con un conteo y un sustantivo usa ICU: `{count, plural, one {# cuenta} other {# cuentas}}`.
