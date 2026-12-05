# D06: vistas guardadas de reportes y pestañas Descuentos y Merma

## Vistas guardadas
- Se guardan en el servidor por usuario y sucursal (máximo 20): `GET/POST /reports/branches/:branchId/saved-views`, `POST .../saved-views/import`, `DELETE .../saved-views/:viewId`. Cliente: `src/shared/api/saved-views-api.ts`; hook: `src/widgets/reports/ui/use-saved-views.ts`; menú: `saved-views-menu.tsx`.
- La lista se pide solo al abrir el menú y se cachea 5 minutos.
- Migración: si el equipo tiene la clave `sazono.reports.views.<branchId>`, la primera apertura envía un único `import` con las vistas limpias (nombre sin caracteres de control, 40 caracteres, sin vacíos ni repetidos). La clave local se borra solo con respuesta 2xx. Un 4xx distinto de 404 no borra nada y cae al GET sin reintentar en esa sesión de página; 5xx o red muestran error con Reintentar.
- Modo dispositivo: ante 404 o 503 `REPORT_VIEWS_UNAVAILABLE` el menú funciona con localStorage y muestra un aviso.
- Cada vista guarda la pestaña actual; al aplicarla se cambia a esa pestaña si el rol la ve.
- Eliminar es optimista con Deshacer; Deshacer espera a que termine el DELETE en vuelo.

## Pestañas Descuentos y Merma
- Solo ADMIN y SUPERVISOR. No lanzan `summary-kpis` y la pestaña Merma no muestra filtros ni vistas.
- Descuentos: totales por motivo, quién aplicó y quién aprobó; aviso de truncado con `totalRows` (con un backend antiguo cae al largo de `rows`).
- Exportar CSV reutiliza `downloadCsv` con `descuentos` y `merma`.
- Textos nuevos en el namespace `ReportsSavedViews`; códigos de error en `ApiErrors.codes`.
