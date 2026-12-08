# Ajustes de plataforma y estado del sistema (super admin)

Interfaz del `platform_admin` para los ajustes guardados en base de datos y el estado de la configuración. El contrato de la API y el modelo están en `sazono-backend-monolith/docs/58-ajustes-de-plataforma.md`.

## Rutas

| Ruta | Widget | API |
| --- | --- | --- |
| `/admin/settings` | `widgets/platform-settings` | `platform-settings-api.ts`: `GET` y `PATCH /platform/settings`, `GET /platform/settings/history` |
| `/admin/system` | `widgets/platform-system` | `GET /platform/system-status` |

Ambas con `RoleGate allow="platform"` y entradas en el menú del super admin (`AdminShell.navSettings`, `navSystem`). Los mensajes de las rutas están en los espacios `PlatformSettings` y `PlatformSystem` (es y en) y registrados en `src/i18n/route-namespaces.json`.

## Ajustes

- Las tarjetas se agrupan por `group` (correo, app del personal, tiempo real). Cada fila muestra el valor efectivo, el origen (`db` = «Configurado aquí», `env`, `default`), quién lo cambió y cuándo, y las acciones Editar, Restaurar por defecto (solo si el origen es `db`) e Historial.
- El formulario se arma por `type` (`email`, `emailList`, `text`, `url`, `integer`, `boolean`) y valida en el cliente con los mismos códigos de regla que devuelve el servidor (`lib/setting-form.ts`); el servidor siempre revalida.
- Los ajustes con `requiresReason` piden un motivo de 10 a 500 caracteres, también al restaurar. Subir `staffApp.minVersionCode` exige confirmar que las tablets con una versión menor quedarán bloqueadas.
- El `PATCH` envía `expectedVersion`. Un 409 `SETTING_VERSION_CONFLICT` recarga la lista y avisa. `tableMissing` deshabilita las acciones y muestra un aviso para aplicar la migración.
- Para agregar un ajuste nuevo no hace falta tocar la UI: se pinta por `type` con las etiquetas que entrega la API. Solo el aviso de la versión mínima es específico de una clave.

## Estado del sistema

Un chequeo por fila (`id`, `level` = `ok` | `warning` | `off`, `detail` opcional) agrupado por `group`. Los textos y la pista de dónde corregirlo salen de claves por `id`; un `id` desconocido usa un texto genérico. Solo se pintan los detalles `pending`, `failed`, `count` y `source`; nunca llegan secretos (la API solo devuelve niveles).

## Otros cambios del panel

- Leads: búsqueda (`q`, con pausa de 300 ms) y un detalle con el mensaje completo, todos los campos y botones de correo, teléfono y WhatsApp (`lib/lead-contact.ts`).
- Restaurantes: búsqueda, pestañas Todos / Activos / Inactivos y «Mostrando N de total».
- Un super admin que abre una ruta de restaurante se redirige a `/admin` (`lib/resolve-role-gate.ts`).
- La tarjeta de estados de cuenta pendientes del resumen aclara que cuenta los emitidos sin cobrar de cualquier mes.
