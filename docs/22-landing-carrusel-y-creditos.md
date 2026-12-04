# 22 Landing: carrusel de fotos y créditos

## Qué es

El hero de la página principal (`/`) muestra un carrusel de seis fotos (cocina, salón, meseros y restaurante) en la columna derecha. Debajo queda la tarjeta de producto `HeroPreviewCard` (claves `preview_*`), que sigue explicando la mesa, las estaciones y la cuenta; el carrusel es el visual principal y la tarjeta lo complementa. En móvil y tablet la columna se apila después de las cifras, así que la primera pantalla no crece.

- Componente: `src/views/home/ui/hero-carousel.tsx` (único client component de la landing; el resto sigue siendo server).
- Fotos: `public/landing/*.webp`, servidas con `next/image` (WebP optimizado, la primera con `preload`, el resto lazy). No hay hosts externos ni dependencias nuevas.
- Textos: namespace `HomePage`, claves `carousel_*` en `messages/es.json` y `messages/en.json`.

## Cómo cambiar las fotos

1. Deja cada foto en `public/landing/` como WebP de 1024x768 (4:3), idealmente bajo 90 KB y sin rostros reconocibles. Con otra proporción se recorta (`object-cover`).
2. Edita la lista `SLIDES` de `hero-carousel.tsx` (`src` y `theme`: `kitchen`, `hall`, `waiters` o `restaurant`). El orden define las posiciones 1 a N.
3. Actualiza las claves `carousel_<n>_alt` (descripción de la foto) y `carousel_<n>_caption` (una línea) en ambos idiomas (es y en); si agregas o quitas fotos, el número `<n>` sigue la posición.
4. Agrega la fuente y la licencia a la tabla de créditos de más abajo. Usa solo fotos con licencia que permita uso comercial (CC0 o equivalente).

## Comportamiento y accesibilidad

- Pista con `scroll-snap-x`: deslizar con el dedo o el trackpad funciona de forma nativa.
- Botones anterior y siguiente, puntos indicadores (clic para ir a una foto) y flechas izquierda y derecha con la pista enfocada. Todos los controles miden 44 px.
- Rotación automática cada 5 s. Se pausa con el mouse encima, con el foco dentro del carrusel, mientras se toca la pista y cuando la pestaña está oculta. Hay un botón visible de pausa y reanudar (WCAG 2.2.2).
- Con `prefers-reduced-motion: reduce` no hay rotación automática ni botón de pausa, y el desplazamiento es instantáneo.
- Semántica: `section` con `aria-roledescription="carousel"` y nombre, cada foto es un grupo `slide` con `aria-label` "n de total". `aria-live` está en `off` mientras rota y en `polite` cuando está pausado o el usuario navega.
- Sin saltos de diseño: la pista tiene proporción fija (4:3; 16:9 entre 640 y 1023 px). El texto sobre la foto usa un degradado negro, legible en tema claro y oscuro.

## Créditos de las fotos

Todas con licencia [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) (dominio público, sin atribución obligatoria; se listan por cortesía). Redimensionadas a 1024x768 y convertidas a WebP.

| Foto | Autor | Página de origen | Licencia | Archivo |
| --- | --- | --- | --- | --- |
| Restaurant Kitchen | Michael Browning | [StockSnap](https://stocksnap.io/photo/restaurant-kitchen-0HCMIT272C) | CC0 1.0 | `kitchen-line.webp` |
| Chef Cook | Fabrizio Magoni | [StockSnap](https://stocksnap.io/photo/chef-cook-J2W0D3CO2L) | CC0 1.0 | `kitchen-plating.webp` |
| Restaurant Waiter | sin autor indicado | [Rawpixel](https://www.rawpixel.com/image/5970347/restaurant-waiter) | CC0 1.0 | `waiter-plate.webp` |
| Serving food | usbotschaftberlin | [Rawpixel](https://www.rawpixel.com/image/8733360/photo-image-hands-public-domain-person) | CC0 1.0 | `waiter-tray.webp` |
| Restaurant Tavern | Skitter Photo | [StockSnap](https://stocksnap.io/photo/restaurant-tavern-IWUAHEIBSE) | CC0 1.0 | `dining-table.webp` |
| Cafe Restaurant | donterase | [StockSnap](https://stocksnap.io/photo/cafe-restaurant-HOHJK6B7TD) | CC0 1.0 | `cafe-interior.webp` |
