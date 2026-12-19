# Stack Tecnológico

Este documento detalla la selección tecnológica propuesta para **1yr Webpage**, optimizada para una experiencia visual interactiva **100% frontend** (sin backend), rápida de desarrollar, sencilla de desplegar como sitio estático y alineada con un flujo de diseño desde Figma.

---

## Resumen del stack

| Capa | Tecnología | Rol principal |
| :--- | :--- | :--- |
| **UI / Framework** | React 19 | Composición declarativa de secciones y componentes |
| **Lenguaje** | TypeScript 5.8 | Tipado estricto de props, datos estáticos y APIs de Three.js/GSAP |
| **Bundler / Dev Server** | Vite 6 | Arranque instantáneo, HMR rápido y build estático optimizado (`dist/`) |
| **Estilos** | Tailwind CSS v4 (`@tailwindcss/vite`) | Utilidades rápidas + `@theme` con design tokens directos desde Figma |
| **Animaciones 2D / Scroll** | GSAP + `@gsap/react` + `ScrollTrigger` | Timelines complejos, entradas coreografiadas y animaciones ligadas al scroll |
| **Smooth Scroll** | Lenis | Scroll suave sincronizado con `ScrollTrigger` y respetando `prefers-reduced-motion` |
| **Gráficos 3D / WebGL** | Three.js | Fondo interactivo, partículas, shaders o modelos `.glb` |
| **Música** | Spotify Embed (`<iframe>`) | Reproductor oficial de playlists/tracks sin backend ni OAuth |
| **Iconografía** | Lucide React | Íconos vectoriales ligeros (complementando SVGs exportados de Figma) |
| **Diseño -> Código** | Figma MCP (`figma-developer-mcp`) | Lectura directa de frames, tokens, tipografías y descarga de assets desde Figma |

---

## Decisiones técnicas y justificación

### 1. ¿Por qué Vite + React en lugar de Next.js o Astro?
- El proyecto **no tendrá backend** ni requiere SSR, rutas API o base de datos.
- Vite genera archivos 100% estáticos (`dist/`) con configuración mínima y excelente soporte para librerías interactivas de cliente como GSAP, Lenis y Three.js (que dependen de `window`, `document` y WebGL).
- Se configuró *code splitting* manual en `vite.config.ts` (`vendor-react`, `vendor-three`, `vendor-motion`) para mejorar el cacheo y evitar un único bundle gigante.

### 2. ¿Por qué Tailwind CSS v4?
- Tailwind v4 se integra directamente como plugin de Vite (`@tailwindcss/vite`) sin necesitar `tailwind.config.js` ni PostCSS adicional.
- La directiva `@theme` en `src/styles/index.css` permite volcar fácilmente colores, tipografías y espaciados extraídos de Figma como CSS custom properties nativas.

### 3. ¿Por qué GSAP + `@gsap/react`?
- GSAP ofrece precisión de timelines, `ScrollTrigger` (pinning, scrub, parallax) y excelente rendimiento en animaciones transform/opacity.
- El hook `useGSAP()` de `@gsap/react` envuelve automáticamente las animaciones en un `gsap.context()` y las limpia al desmontar componentes en React StrictMode, evitando fugas de memoria o duplicación de triggers.

### 4. ¿Por qué Lenis para el scroll?
- El scroll nativo del navegador suele ser escalonado con rueda de ratón o trackpad y puede sentirse abrupto cuando hay escenas WebGL o animaciones `ScrollTrigger` con `scrub`.
- **Lenis** suaviza la inercia del scroll sin secuestrar la barra de desplazamiento nativa ni romper la accesibilidad, permitiendo que `ScrollTrigger` y Three.js reaccionen a una posición interpolada mucho más fluida.
- En `src/hooks/useSmoothScroll.ts` está conectado directamente al `gsap.ticker` (con `lagSmoothing(0)`) para evitar desincronización entre frames del scroll y animaciones. Se desactiva automáticamente cuando el usuario tiene activado `prefers-reduced-motion`.

### 5. Three.js puro vs React Three Fiber (R3F)
- **Decisión inicial:** Se arrancó con **Three.js directo** encapsulado en componentes dedicados dentro de `src/scenes/` (como `HeroCanvas.tsx`).
  - **Ventajas:** Menor peso del bundle, control total del ciclo de vida WebGL (`dispose`, `ResizeObserver`, `requestAnimationFrame`), integración directa con timelines de GSAP sin re-renders de React y cero fricción con actualizaciones de React 19.
- **Ruta de evolución opcional:** Si el diseño final de Figma requiere una escena 3D muy compleja con muchos objetos interactivos, luces, post-procesado o modelos GLTF con estado de React, se puede añadir `@react-three/fiber` + `@react-three/drei` más adelante sin cambiar el resto de la arquitectura.

### 6. Spotify mediante `<iframe>` oficial
- Evita completamente tener que registrar una app en Spotify Developer Dashboard, manejar tokens OAuth o mantener un backend para refrescar credenciales.
- El componente `src/components/SpotifyEmbed.tsx` acepta URLs estándar de Spotify o URIs (`spotify:playlist:...`) y construye automáticamente la URL `/embed/`.

---

## Opciones de despliegue estático (sin backend)

Al ejecutarse `npm run build`, Vite genera la carpeta `dist/` lista para publicarse gratis en:

1. **Vercel** (recomendado): detección automática de Vite, previews por PR y CDN global.
2. **Cloudflare Pages**: excelente rendimiento estático y ancho de banda ilimitado.
3. **Netlify**: despliegue continuo simple desde GitHub.
4. **GitHub Pages**: viable si el repo es público (ajustando `base: '/1yr_webpage/'` en `vite.config.ts`).
