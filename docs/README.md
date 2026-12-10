# Sazono UI - Docs

## Orden recomendado

1. [01 Product Context UI](01-product-context-ui.md)
2. [02 Frontend Architecture](02-frontend-architecture.md)
3. [03 Frontend AI Context](03-frontend-ai-context.md)
4. [04 Implementation Plan](04-implementation-plan.md)
5. [05 Admin Dashboards and UX](05-admin-dashboards-and-ux.md)
6. [06 Mesero y Cocina](06-mesero-y-cocina.md)
7. [07 Split Bill y Abandono](07-split-bill-y-abandono.md)
8. [08 Vista Consolidada de Cuentas Abiertas](08-vista-consolidada-cuentas-abiertas.md)
9. [09 Huecos Incrementales](09-huecos-incrementales.md)
10. [10 Fase 5: Paquete de Carta](10-fase-5-paquete-de-carta.md)
11. [11 Fase 6: Control de Acceso por Sucursal y Login por Restaurante](11-fase-6-acceso-por-sucursal-y-login.md)
12. [12 Fase 7: Landing Marketera y Captura de Leads](12-fase-7-landing-marketera-y-leads.md)
13. [13 App Nativa de Mesero y Cocina: Decisión de Arquitectura (Capacitor)](13-app-mesero-capacitor.md)
14. [14 Fase 8: Mesas, Cocina y Modificadores](14-fase-8-mesas-cocina-y-modificadores.md)
15. [15 Fase 9: Simplificación de Mesas del Salón y Asignación Formal](15-fase-9-simplificacion-mesas-y-asignacion.md)
16. [16 Notificaciones Push y Login por PIN](16-notificaciones-push-y-login-por-pin.md)
17. [17 Fase 10: Comensales al Abrir Mesa y Zonas del Salón](17-comensales-y-zonas-de-mesa.md)
18. [18 Integración de Mercado Pago (Checkout con Tarjeta y Conexión de Cuenta)](18-mercado-pago-checkout.md)
19. [19 Transbank y Checkout Multi-Proveedor](19-transbank-y-checkout-multi-proveedor.md)
20. [20 Fix: Race Condition en Refresh de Sesión](20-fix-race-condition-refresh-sesion.md)
21. [21 Auditoría de la UI: Arquitectura y Convenciones](21-auditoria-arquitectura-y-convenciones-ui.md)
22. [22 Landing: carrusel de fotos y créditos](22-landing-carrusel-y-creditos.md)
23. [23 Glosario de textos (es / en)](23-glosario-de-textos.md)

Fuera de la numeración: [Glosario de textos de la interfaz](glosario.md), con las reglas para escribir `messages/es.json` y `messages/en.json`. [Pruebas automáticas de la interfaz](pruebas-automaticas.md): `npm test` y `npm run test:e2e`.

Nota: el doc 21 describe el estado de la UI después de la auditoría integral (sistema de diseño y accesibilidad, paquetes de mensajes por área, cliente HTTP y sesión, rendimiento, pantallas, errores y variables de entorno). Si difiere de un doc anterior, manda el 21; su tabla "Documentos previos superados" lista qué afirmaciones cambiaron.

Nota: los docs 18 y 19 cubren solo el lado frontend de pagos (checkout,
selector de pasarela, panel de conexion). Para el mapa completo del sistema
de pagos (flujos de dinero, por que existen dos pasarelas, matriz de
capacidad flujo x proveedor, gaps conocidos consolidados) ver
`sazono-backend-monolith/docs/24-pagos-vision-general.md`.

## Documentos de la ronda 5 (sin número)

Llevan el prefijo `r5-` y la clave de la función (D01 a D19) o del pendiente en vez de un número; otros documentos los enlazan con ese nombre.

- [r5-d01-horarios-admin.md](r5-d01-horarios-admin.md): editor de horarios de atención y ventanas por categoría en el panel de administración.
- [r5-d01-horarios-qr-personal.md](r5-d01-horarios-qr-personal.md): horarios de atención y ventanas por categoría en el QR del comensal y en la hoja de nuevo pedido del personal.
- [r5-d06-vistas-guardadas.md](r5-d06-vistas-guardadas.md): vistas guardadas de reportes en el servidor y pestañas Descuentos y Merma.
- [r5-d17-politica-de-seguridad-de-contenido.md](r5-d17-politica-de-seguridad-de-contenido.md): CSP obligatoria con nonce por petición, modo CSP_MODE, endpoint de reportes y humo de verificación.
- [r5-d18-rendimiento-ui.md](r5-d18-rendimiento-ui.md): mensajes por ruta (RouteMessages) y el verificador check-route-messages.
- [r5-d18-carga-diferida-presupuestos.md](r5-d18-carga-diferida-presupuestos.md): D18b, carga diferida del cobro, la vista previa de la carta y los grupos de modificadores, y presupuestos de peso por ruta.
- [r5-c096-convergencia-diseno.md](r5-c096-convergencia-diseno.md): C096, variante `plain` de Card, InlineAlert y EmptyState compartidos y cómo migrar cajas artesanales.

## Documentos de la ronda 6 (sin número)

- [r6-ajustes-de-plataforma-ui.md](r6-ajustes-de-plataforma-ui.md): páginas *Ajustes* y *Estado del sistema* del super admin, mejoras de Leads y Restaurantes.

## Documentos de la ronda 7 (sin número)

- [r7-ayuda-y-guias.md](r7-ayuda-y-guias.md): ayuda dentro de la app (centro `/ayuda`, lanzador «?» del encabezado, avisos «i», recorridos con driver.js), cómo agregar artículos, recorridos y avisos, la guía de ayuda para soporte (triaje de llamadas, verificar a quien llama, escalar a un propietario), el mensaje prellenado de «Contactar a soporte» y su presupuesto de carga.
- [r7-roles-de-plataforma-y-equipo-ui.md](r7-roles-de-plataforma-y-equipo-ui.md): roles `OWNER` y `SUPPORT` en la UI (menú, `RoleGate platformOwner`, pantallas de solo lectura para soporte, incluido el detalle del restaurante con diagnóstico de acceso, estado operativo, cambios y comisión) y la página `/admin/platform-team` (cuentas, contraseña inicial, cambio de rol y sesiones de soporte recientes).
- [r7-ver-como-ui.md](r7-ver-como-ui.md): Ver como (sesión de soporte de solo lectura): flujo en pestaña nueva, dónde se guarda la sesión, las tres capas de solo lectura, qué se oculta o se deshabilita en la vista (QR, Cobrar, Caja, cobros con terminal), el límite de 3 vistas y cómo hacer que un botón nuevo respete la vista.

## Documentos de la ronda 8 (sin número)

- [r8-endurecimiento-de-seguridad-ui.md](r8-endurecimiento-de-seguridad-ui.md): endurecimiento tras la auditoría: proxy `/api/backend` (rutas, cabeceras, secreto), `API_BASE_URL` https, CSP sin apagado en producción, enlace de Mercado Pago validado, enlaces `mailto:`, caducidad del último pedido en el QR y reembolsos del cajero sin tope (siempre PIN).

## Objetivo

Estos documentos existen para que una IA que trabaje en el frontend tenga suficiente contexto de producto y arquitectura sin cargar detalles internos del backend que no necesita para avanzar.
