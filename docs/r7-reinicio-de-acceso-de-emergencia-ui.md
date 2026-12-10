# R7: reinicio de acceso de emergencia (UI)

Botón **Restablecer acceso** en la tarjeta de cada persona del equipo de un restaurante, solo para el propietario de la plataforma (`OWNER`). Le da a la persona una contraseña temporal nueva cuando no puede entrar por ningún camino normal: no hay otro administrador que pueda restablecerla y ya no tiene el correo de recuperación (o el correo del sistema está apagado).

Decisión del dueño (2026-12-09): existe, es **solo para `OWNER`** y nunca para `SUPPORT`. El contrato del servidor (guardas, orden interno, auditoría, aviso por correo) está en `sazono-backend-monolith/docs/63-reinicio-de-acceso-de-emergencia.md`. Aquí solo se resume lo que la UI usa y cómo se construyó.

## Quién lo ve

| Quien mira | Resultado |
| --- | --- |
| `OWNER` (o `platform_admin` sin `platformRole`, que el servidor trata como `OWNER`) | Botón en la tarjeta de cada persona **activa y con correo** |
| `SUPPORT` | No ve el botón y, si el diálogo llegara a montarse, no pinta nada |
| Sin sesión o perfil de restaurante | No ve el botón |
| Persona `INVITED` o `DISABLED`, o sin correo en la cuenta | El botón no se ofrece (el servidor respondería `STAFF_RESET_USER_INACTIVE` o `STAFF_RESET_EMAIL_MISMATCH`) |

El permiso se decide en tres capas, de la más cercana al usuario a la que manda:

1. **Tarjeta** (`restaurant-member-card.tsx`): `canResetStaffAccess(isPlatformOwner, member)` (`lib/staff-access-reset.ts`) con el rol sacado del store de sesión (`resolvePlatformRole(state.user) === "OWNER"`). La tarjeta no recibe el permiso como propiedad: lo deriva ella, así que un padre que se olvide de pasarlo no puede habilitarlo por error. Solo pide `restaurantId` al detalle.
2. **Diálogo** (`staff-access-reset-dialog.tsx`): vuelve a comprobar el rol y la existencia del correo y no pinta nada si no se cumplen.
3. **Servidor**: `@RequirePlatformOwner` y una relectura sin caché de `platform_admins`. Un `SUPPORT` recibe `403 PLATFORM_OWNER_REQUIRED`.

## Contrato que usa la UI

`POST /restaurants/:restaurantId/staff/:staffUserId/password-reset` (`adminApi.resetStaffAccessAsPlatform`, `shared/api/admin-api.ts`).

- Cuerpo: `{ reason, confirmEmail }`, los dos recortados. `reason` de 10 a 500 caracteres, `confirmEmail` de 1 a 254. Cualquier otra propiedad da 400, así que la UI no puede ni quiere mandar una clave elegida.
- Respuesta `200` (con `Cache-Control: no-store`): `{ staffUserId, email, temporaryPassword }`. La clave tiene 12 caracteres y solo viaja en esta respuesta.
- Límite: 5 por minuto por administrador (429).
- Sin campos nuevos en otras rutas, sin cambios de esquema.

## El diálogo

Se abre desde la tarjeta con el botón **Restablecer acceso** (`KeyRound`, `variant="outline"`, `aria-label="Restablecer acceso de {nombre}"`, que empieza igual que el texto visible para que quien dicta «clic en Restablecer acceso» lo active). Al cerrarse devuelve el foco a ese botón.

1. **Aviso de verificación** (`InlineAlert` de advertencia, siempre visible): antes de seguir hay que comprobar quién pide esto **fuera de la aplicación** (devolver la llamada a un número ya registrado o confirmar datos del negocio), porque equivale a entregar la cuenta. Un mensaje o una llamada que llegan desde los datos que se quieren reemplazar no bastan.
2. **Persona**: nombre y correo de la cuenta.
3. **Qué pasa al confirmar** (4 puntos): clave temporal nueva, sesiones cerradas y bloqueo por intentos fallidos quitado, queda registrado con el nombre del operador y el motivo (lo ve el dueño del restaurante), se intenta enviar un aviso al correo sin la clave (el servidor lo hace de mejor esfuerzo: no sale si el correo del sistema está apagado, y el texto lo dice).
4. **Motivo**: `TextArea`, `maxLength` 500, contador en vivo «N de 500 caracteres (mínimo 10)» sobre el texto **recortado**, en rojo si hay texto y no cumple.
5. **Correo de confirmación**: `type="email"`, `autoComplete="off"`, sin autocapitalizar ni corregir. Se compara sin distinguir mayúsculas ni espacios de los bordes (`normalizeEmail`) y una línea con `aria-live="polite"` dice «Todavía no coincide…» o «El correo coincide…». Pegar está permitido: la confirmación evita tocar a la persona equivocada, no es una prueba de tipeo.
6. **Botón destructivo** (`variant="destructive"`): deshabilitado hasta que el motivo es válido **y** el correo coincide (`accessResetFormState().canSubmit`). El servidor vuelve a validar las dos cosas.

Todo el estado del formulario y del resultado es local (`useState`). No hay `useMutation` ni consulta: ver «La clave».

### La clave

- Se llama a `adminApi` directamente con un `async` y estado local (`pending`, `error`, `access`). **No se usa `useMutation`** a propósito: el `MutationCache` de react-query conserva el `data` de cada mutación durante `gcTime` (5 minutos), y la clave quedaría en una caché que otros componentes pueden leer.
- La clave vive solo en el estado `access` del diálogo, que se monta únicamente mientras está abierto (`{canReset && resetOpen ? <Dialog/> : null}` en la tarjeta). Al cerrar se pone `access` en `null`, se vacían motivo y correo y el diálogo se desmonta, así que el estado desaparece.
- No se escribe en `localStorage`, `sessionStorage`, URL ni en ningún `console.*`. El aviso «Clave copiada» no lleva la clave.
- Se muestra en un `<code translate="no" class="select-all">` dentro de `AccessResultView`, con el botón **Copiar clave** (`navigator.clipboard.writeText`, con aviso si el navegador lo rechaza). El foco pasa al botón Copiar al mostrarse el resultado y ese botón apunta con `aria-describedby` a la línea «Se muestra una sola vez».
- El resultado dice que: se muestra una sola vez (si se pierde hay que repetir), se cerraron todas sus sesiones, hay que compartirla por un canal seguro (de preferencia una llamada a un número ya registrado, no un chat ni un correo) y que la persona debe cambiarla apenas entre con «Cambiar contraseña». El sistema **no** obliga a cambiarla: sigue valiendo hasta que la persona lo haga (doc 63, «Qué NO hace»).
- Tras el éxito se invalida `["admin","restaurants"]` para que la tarjeta refleje el bloqueo de ingreso que se acaba de quitar.

### Escape y clic fuera

Decisión: **mientras la clave está en pantalla y todavía no se copió, Escape y el clic fuera no cierran el diálogo**. Solo cierra el botón explícito **Listo, cerrar**.

- Por qué: la clave no se puede volver a ver. Un Escape o un clic de más (por ejemplo al cambiar de ventana para pegarla) obligaría a repetir todo: otro motivo, otra fila de auditoría, otro cupo de los 5 por minuto, y la clave que aún no se había entregado quedaría invalidada.
- Una vez que **Copiar clave** funcionó (`copied`), Escape y el clic fuera vuelven a cerrar: ya hay copia.
- El botón **Listo, cerrar** siempre cierra, copiada o no, porque es una decisión explícita y el texto junto a la clave ya avisa que no se mostrará otra vez.
- Costo para teclado: el foco cae en **Copiar clave**, así que Enter copia y desde ahí Escape ya funciona. Si el navegador niega el portapapeles, queda la clave seleccionable (`select-all`) y **Listo, cerrar**.
- Mientras la petición está en curso (`pending`) nada cierra el diálogo, tampoco **Cancelar**: la petición no se puede cancelar y cerrar ocultaría una clave que el servidor ya cambió.
- En el formulario (sin clave) Escape y el clic fuera cierran y descartan el borrador.

### Errores

`accessResetErrorKey` (`lib/staff-access-reset.ts`, puro) convierte el código del servidor en una clave de mensaje local `RestaurantDetail.accessReset.errors.*`; lo que no reconoce sigue el camino común de `apiErrorMessage` (por ejemplo `PLATFORM_OWNER_REQUIRED`, 401, red, 500).

| Respuesta | Mensaje (clave) |
| --- | --- |
| 409 `STAFF_IDENTITY_SHARED` | `identityShared`: la cuenta es también de otro restaurante o de la plataforma; la persona debe usar «¿Olvidaste tu contraseña?» |
| 409 `STAFF_RESET_USER_INACTIVE` | `inactive` |
| 400 `STAFF_RESET_EMAIL_MISMATCH` | `emailMismatch` (el servidor no revela el correo real) |
| 404 `STAFF_USER_NOT_FOUND` | `notFound` |
| 400 `PASSWORD_REJECTED` | `passwordRejected` («inténtalo de nuevo para crear otra») |
| 400 `VALIDATION_FAILED` | `validation` |
| 429 (o `RATE_LIMITED`) | `rateLimited`: «5 restablecimientos por minuto» |
| Tiempo agotado (`isApiTimeout`) | `timeout`: puede que el acceso ya haya cambiado sin que llegara la clave; repetirlo crea una clave nueva |

El error aparece dentro del diálogo (`InlineAlert`, `role="alert"`) y el formulario sigue editable. Repetir es seguro: cada intento crea una clave nueva.

## Carga diferida y mensajes

- El diálogo se carga con `next/dynamic` (`ssr: false`) desde `ui/lazy-staff-access-reset-dialog.ts` y solo se pide cuando se pulsa el botón por primera vez. `scripts/check-route-bundles.mjs` tiene una entrada nueva en `SOURCE_BOUNDARIES` (`staff-access-reset-dialog`) que falla si algo lo importa de forma estática fuera de ese archivo y de su prueba.
- Los textos viven en `RestaurantDetail.accessReset` (es y en), así que ya están declarados para `page/admin/restaurants/[restaurantId]` y no hizo falta tocar `route-namespaces.json`. La etiqueta de la tarjeta y de la auditoría usan `RestaurantDetail.accessReset.trigger*` y `AdminActivity.actions.PLATFORM_STAFF_PASSWORD_RESET`.
- El botón y sus textos sí viajan con la ruta del detalle; el diálogo (formulario, resultado y librerías de formulario) no.
- Las cifras de `route-budgets.json` no se midieron aquí: se miden al final con un `next build` limpio.

## Qué ve el dueño del restaurante

La fila `PLATFORM_STAFF_PASSWORD_RESET` aparece en su «Registro de actividad» como «Sazono restableció el acceso de una persona del equipo», con el nombre de pila del operador («Camila (Equipo Sazono)») y el motivo, igual que las vistas de soporte. El detalle desplegable muestra `{ "method": "TEMPORARY_PASSWORD" }`; la clave y el correo nunca están en la fila.

## Ayuda

- `platform.emergency-access-reset` (solo `platform`, es y en): cuándo y cómo usarlo, con el aviso de verificación, los seis pasos, lo que hace y lo que falla. Aparece como ayuda de la pantalla `/admin/restaurants/[id]` solo para propietarios.
- `platform.support-triage` (soporte): nuevo punto «No puedo recuperar mi acceso»: soporte no puede restablecerlo, se escala a un propietario, quien lo hace solo tras comprobar a la persona por un canal que ya conocía.
- `platform.support-escalate` (soporte): el último punto de «Solo un propietario puede» ahora nombra «Restablecer acceso» en lugar de «no hay un botón para eso».
- `platform.roles`: la lista del rol Propietario suma «Restablecer acceso» y la de lo que soporte no puede, también.
- `troubleshooting.forgot-password` y `troubleshooting.emails-not-arriving`: si ya no se tiene acceso al correo y no hay otro administrador, se contacta a soporte de Sazono; un propietario lo restablece tras verificar la identidad, y se entrega una contraseña temporal que hay que cambiar.
- Ningún artículo visible para soporte enlaza a `platform.emergency-access-reset` en `related` (una prueba lo exige).

## Piezas

| Pieza | Archivo |
| --- | --- |
| Función de API y tipos | `src/shared/api/admin-api.ts` (`resetStaffAccessAsPlatform`, `PlatformStaffAccessResetRequest/Result`) |
| Reglas puras: validación, comparación de correo, errores, permiso | `src/widgets/platform-dashboard/lib/staff-access-reset.ts` |
| Diálogo y vista del resultado | `src/widgets/platform-dashboard/ui/staff-access-reset-dialog.tsx` |
| Carga diferida | `src/widgets/platform-dashboard/ui/lazy-staff-access-reset-dialog.ts` |
| Botón y montaje | `src/widgets/platform-dashboard/ui/restaurant-member-card.tsx` (el detalle solo le pasa `restaurantId`) |
| Etiqueta de la auditoría | `messages/{es,en}.json` → `AdminActivity.actions.PLATFORM_STAFF_PASSWORD_RESET` |

## Pruebas

- `lib/staff-access-reset.test.ts`: límites del motivo (9, 10, 500, 501 y espacios), correo sin distinguir mayúsculas ni espacios, correo ausente, botón habilitado solo con las dos condiciones, mapa de errores y regla de quién puede.
- `ui/staff-access-reset-dialog.test.ts` (render estático con el store de sesión simulado): aviso de verificación fuera de banda, contador, campo de confirmación, botón de envío deshabilitado de inicio, nada para soporte, sin sesión, sin correo, y la vista del resultado (una sola vez, Copiar, canal seguro, cambio al entrar, la clave aparece una sola vez en el HTML).
- `ui/restaurant-member-card.test.ts`: botón visible para `OWNER` y para un `platform_admin` sin rol, oculto para `SUPPORT`, sin sesión, perfil de restaurante, persona invitada, desactivada o sin correo, y el diálogo no se monta hasta pulsarlo.
- `widgets/admin-activity`: la etiqueta existe en es y en, y la fila muestra operador y motivo.
- `features/help/model/support-help.test.ts`: la guía de triaje escala el acceso perdido a un propietario y verifica por un canal conocido, soporte no ve ni enlaza la guía del propietario, y la guía del propietario tiene aviso, pasos y ruta.
- `e2e/staff-access-reset.spec.ts` (Playwright, `/api/backend` simulado con `installBackend`, portapapeles simulado): `OWNER` ve el botón y `SUPPORT` no (y no se llama a la ruta); el éxito muestra la clave una sola vez y manda `{ reason, confirmEmail }` con el token de plataforma; Escape no cierra antes de copiar y sí después, con el foco de vuelta en el botón; **Listo, cerrar** cierra sin copiar y, al reabrir, el formulario está vacío, no queda la clave en la página ni en `localStorage`/`sessionStorage`/URL; un 409 `STAFF_IDENTITY_SHARED` muestra el mensaje y deja el formulario editable. Se corre con `npm run build` previo y `npx playwright test e2e/staff-access-reset.spec.ts --project=desktop`.
- `check:messages` (paridad es/en y namespaces por ruta) y `check-route-bundles.mjs` (límites estáticos).

El render estático de los `*.test.ts` no tiene DOM, así que Escape, el foco y los estados del diálogo los cubre el e2e de arriba.
