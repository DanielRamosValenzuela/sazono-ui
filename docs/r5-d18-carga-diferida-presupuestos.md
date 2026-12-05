# D18b: carga diferida y presupuestos de peso por ruta

## Piezas diferidas
- `BillPayDialog` (cobro de cuenta, arrastra `TerminalChargePanel` y `BillTaxDocuments`): se importa solo desde `src/features/bill-payment/ui/lazy-bill-pay-dialog.ts` (`next/dynamic`, `ssr: false`). `floor-console.tsx` y `counter-board.tsx` usan ese módulo; el diálogo se monta solo con su bandera de abierto.
- `MenuView` (vista previa de la carta) y `ModifierGroupsEditor`: se importan solo desde `src/widgets/menu-studio/ui/lazy-dialogs.tsx`, con `Skeleton` como respaldo de carga.
- Precarga ociosa a los 3 s: `preloadFloorDialogs()` (incluye `preloadBillPayDialog()`) en la consola de sala y `preloadMenuStudioDialogs()` en el estudio de menú.
- Regla: no importar de forma estática `bill-pay-dialog`, `modifier-groups-editor` ni `qr-experience/ui/menu-view` (desde el estudio de menú) fuera de esos dos módulos: se anula el ahorro sin aviso. `check-route-bundles.mjs` lo detecta (`import type` está permitido).

## Chunk caído
`src/shared/lib/chunk-load-error.ts` exporta `isChunkLoadError`. `staff/error.tsx` y `admin/error.tsx` recargan la página en Reintentar cuando el error es de chunk (React.lazy cachea la promesa rechazada, `reset()` repetiría el mismo error); en los demás casos llaman `reset()`.

## Presupuestos
- `npm run check:bundles` (`node scripts/check-route-bundles.mjs --strict`) corre tres bloques: límites estáticos (siempre, sale con 1), KB gzip de primer load por ruta contra `scripts/route-budgets.json` y gzip de los HTML prerenderizados (`htmlGzMaxKB`).
- Los tamaños de JS salen de `.next/diagnostics/route-bundle-stats.json`, que solo escribe un build Turbopack (`npx next build`, sin `--webpack`). Si falta o es más viejo que `.next/BUILD_ID` menos 60 s, el script lo dice y sale con 2 con `--strict` (0 sin él); no inventa números.
- Actualizar: `npx next build` y luego `node scripts/check-route-bundles.mjs --init` (baseline redondeado hacia arriba, techo = baseline + 3 KB, HTML = medición + 2 KB). Revisar el diff y bajar a mano los techos de rutas que mejoraron.
- Líneas base (master con D01 a D16, antes de D18): `/staff` 329.9 KB gzip, `/staff/menu` 343.0, compartido por todas 203.4. Con d18b: 322.3 (-7.6) y 335.1 (-7.9). Techos: `/staff` 324 y `/staff/menu` 337.
- En un worktree con `node_modules` como junction Turbopack falla; se mide en el checkout principal o con `turbopack.root` apuntando a la carpeta que contiene ambos.
- `htmlGzMaxKB` refleja el HTML actual (unos 54.6 KB gzip en staff y 49.5 en admin). Al fusionar d18a (mensajes por ruta) se deben bajar a medición + 2 KB (objetivo 28, 17, 16, 24, 16, 18, 15 y 24 KB para staff, caja, cocina, menú, impresión, admin, equipo y reportes).
