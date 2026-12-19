# Roadmap del Proyecto · Una noche nuestra ("Tuyo")

Plan de acción actualizado tras integrar completamente la guía de interacción `#81:2`.

---

## Fase 0 — Setup inicial y MCP (Completada)
- [x] Configurar servidor MCP de Figma (`figma-developer-mcp`).
- [x] Inicializar arquitectura React 19 + Vite 6 + TypeScript + Tailwind CSS v4 + GSAP + Lenis + Three.js + Spotify Embed.

## Fase 1 — Diseño, Tokens y Maquetación Base (Completada)
- [x] Extraer retícula (12 cols / 1440px), paleta, gradientes y tipografías Google Fonts (`#65:2`, `#58:2`).
- [x] Renombrar `adificio_art:nouveau.webp` → `edificio_art_nouveau.webp` y conectar los 9 assets locales en `src/data/assets.ts`.
- [x] Documentar sistema de diseño, flujo oficial e inventario de assets (`docs/`).

## Fase 2 — Implementación de Interacciones (`#81:2`) (Completada)
- [x] **01 · Portada:** Vapor 2D con inercia que responde solo al puntero (`HeroVaporCanvas.tsx`), con título/pintura quietos y fallback estático en táctil / `prefers-reduced-motion`.
- [x] **02 · Nubes:** Velo fijo detrás + dos nubes móviles con `ScrollTrigger` que se abren a los lados sin dejar ver la línea horizontal.
- [x] **03 · Carta:** Sección dimensionada por el estado abierto (edificio absoluto arriba, sin hueco muerto antes de la galería), apertura de alas en scroll y estado abierto directo con `prefers-reduced-motion`.
- [x] **04 · Galería:** Carrusel horizontal con transición direccional, fondo/marcos fijos, swipe táctil (`touch-pan-y`) sin bloquear scroll vertical y navegación por teclado.
- [x] **05 · Escena final:** Globo y pintura fijos, `radiogroup` accesible (`Sí / No / Tal vez`) con teclado e indicador de selección con `✓` + subrayado (no solo color).
- [x] **Banda sonora:** Cajón flotante discreto con `<iframe>` de Spotify.

## Fase 3 — Pendientes de Assets, Decisiones y Pulido (En curso)
- [ ] Subir `nube.webp` (o `.png`) transparente a `src/assets/images/` para reemplazar la bruma CSS de las nubes móviles.
- [ ] Subir las fotos reales de la galería (`galeria_01.webp`, `galeria_02.webp`, `galeria_03.webp`...).
- [ ] Confirmar fecha exacta para `"Juntos desde"`, texto final de `La carta` y URL real de Spotify en `src/data/content.ts`.
- [ ] Confirmar detalles marcados "por confirmar" en `#81:2`: orden definitivo de fotos, si mostrar botones visibles `Anterior`/`Siguiente` en escritorio, comportamiento en extremos del carrusel (circular vs tope) y acción al responder `Sí / No / Tal vez`.
- [ ] Revisar visualmente en navegador (`npm install && npm run dev`) el ajuste exacto de los encuadres (`beso_cut.webp`, junta de nubes y apertura de `edificio_art_nouveau.webp`) y decidir si vale la pena explorar vapor 3D con Three.js (opcional).
