# Arquitectura y Convenciones

Este documento describe cómo está organizado el código de **1yr Webpage** y qué reglas seguir al construir la página una vez se importe el diseño desde Figma.

---

## Principios de arquitectura

1. **Frontend puro y declarativo:** Ninguna lógica depende de un servidor propio. Todo el contenido vive en módulos locales (`src/data/`) o assets estáticos (`src/assets/`, `public/`).
2. **Separación de responsabilidades:**
   - `src/sections/`: Bloques visuales principales de la página (Hero, Historia/Timeline, Galería, Soundtrack, Cierre/Footer).
   - `src/components/`: Piezas reutilizables e independientes de una sección específica (botones, tarjetas, `SpotifyEmbed`, contenedores tipográficos).
   - `src/scenes/`: Escenas WebGL / Three.js aisladas del estado frecuente de React.
   - `src/lib/`: Instancias y utilidades compartidas (`gsap.ts`, helpers matemáticos, etc.).
   - `src/hooks/`: Hooks reutilizables (`useSmoothScroll.ts`, observadores, media queries).
   - `src/data/`: Textos, fechas, metadatos, URLs de Spotify y listas de contenido para poder editar el copy sin tocar JSX.
   - `src/styles/`: Estilos globales y tokens de diseño sincronizados con Figma (`index.css`).

---

## Flujo de trabajo: Figma -> Código

Cuando el diseño en Figma esté listo y nos conectemos vía MCP:

1. **Extracción de tokens:** Leer colores, escalas tipográficas, radios y espaciados del archivo de Figma y volcarlos en `@theme` dentro de `src/styles/index.css`.
2. **Carga de fuentes:** Agregar las fuentes definidas en Figma (Google Fonts en `index.html` o archivos `.woff2` locales en `src/assets/fonts/`).
3. **Descarga de assets:** Exportar imágenes, ilustraciones y SVGs complejos mediante la herramienta MCP `download_figma_images` hacia `src/assets/` o `public/media/`.
4. **Construcción por secciones:** Implementar cada frame/sección en `src/sections/<NombreSeccion>.tsx` de arriba hacia abajo, manteniendo diseño responsivo (mobile-first + breakpoints de Figma).
5. **Capa de movimiento y 3D:** Añadir timelines de GSAP y conectar el progreso del scroll o interacciones con la escena de Three.js.

---

## Buenas prácticas de GSAP y Animaciones

- **Registro centralizado:** Importar siempre `gsap`, `ScrollTrigger` y `useGSAP` desde `@/lib/gsap` para garantizar que los plugins estén registrados una sola vez.
- **Limpieza automática:** Usar siempre `useGSAP(..., { scope: containerRef })` en lugar de `useEffect` manual para animaciones GSAP.
- **Propiedades aceleradas por GPU:** Priorizar `transform` (`x`, `y`, `scale`, `rotation`) y `opacity`. Evitar animar `top`, `left`, `width` o `height`.
- **Accesibilidad (`prefers-reduced-motion`):** Comprobar `prefersReducedMotion()` antes de disparar animaciones continuas, smooth scroll o rotaciones WebGL.

---

## Buenas prácticas de Three.js / WebGL

- **Limitar DPR:** Mantener `renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))` para evitar caídas de FPS en pantallas HiDPI/Retina.
- **Liberación de memoria:** Toda geometría, material, textura y `WebGLRenderer` debe llamar a `.dispose()` en el cleanup del `useEffect`.
- **Resizing eficiente:** Usar `ResizeObserver` sobre el contenedor en vez de depender únicamente de `window.resize`.
- **Modelos 3D (si se usan):** Guardar archivos `.glb` comprimidos (Draco/Meshopt) en `public/models/` y cargarlos de forma diferida para no bloquear el primer pintado.
- **Mobile fallback:** Si una escena 3D resulta pesada en dispositivos móviles, reducir conteo de partículas/resolución o mostrar una alternativa ligera en CSS/SVG.
