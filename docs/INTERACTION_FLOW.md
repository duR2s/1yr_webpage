# Flujo Narrativo y Guía de Interacción (Oficial · `#81:2`)

Especificación de comportamiento basada directamente en **`Una noche nuestra · Guía de interacción` (`#81:2`)**, el escritorio definitivo con arte (`#65:2`) y el wireframe explicativo de la carta (`#72:17`).

**Regla general:** El recorrido tiene **cinco secciones**. No recuperar el interludio ASCII ni la invitación anterior.

---

## 01 · Portada: nubes con desplazamiento WebGL al puntero — ✅ Implementado
- **Archivo:** `src/sections/HeroSection.tsx` + `src/scenes/HeroCloudDisplacement.tsx`
- **Retícula y proporciones:** El título `"Tuyo"` (blanco translúcido `rgba(255, 255, 255, 0.22)`) y el monolito de *El Beso* ocupan las **10 columnas interiores** (`col-start-2 col-span-10`, dejando libres las columnas 1 y 12) y escalan juntos proporcionalmente mediante unidades de contenedor (`cqw`).
- **Simulación de gas (Mapa de desplazamiento Trail Canvas en Three.js):**
  - Un `<canvas>` 2D oculto registra la estela direccional del cursor y se disipa gradualmente hacia el reposo (`rgb(128, 128, 0)`).
  - Un `ShaderMaterial` en Three.js deforma las coordenadas UV del cielo con turbulencia FBM ponderada por una máscara de nubes, abriendo y cerrando el vapor suavemente (pausando el loop GPU en reposo y fuera de pantalla).
  - **El título, el subtítulo y la pintura (*El Beso*) permanecen completamente quietos.**
  - En pantallas táctiles (`pointer: coarse`) o con `prefers-reduced-motion`, el shader no se monta y la portada funciona con la imagen estática.

## 02 · Nubes: abrir paso al contador — ✅ Implementado
- **Archivo:** `src/sections/HeroSection.tsx` (junta con `src/sections/CounterSection.tsx`)
- **Comportamiento:**
  - **Velo fijo detrás (`.bg-cloud-mist-fixed`):** No se mueve durante el scroll; tiene una franja central blanca sólida que se difumina suavemente hacia arriba y abajo para garantizar que **la línea horizontal de unión jamás sea visible** (inicio, mitad, fin ni al subir).
  - **Nubes móviles delante:** Con `ScrollTrigger` (`scrub: true`, reversible al subir), la nube izquierda y la nube derecha se desplazan ligeramente hacia los lados (`±9%`) y arriba (`-18px`) para abrir paso visual al contador `"Juntos desde"` sin descubrir nunca la junta.

## 03 · Carta: el estado abierto define la altura — ✅ Implementado
- **Archivo:** `src/sections/LetterSection.tsx`
- **Comportamiento:**
  - **Sin altura de maqueta estática:** El edificio invertido (`edificio_art_nouveau.webp`) está en `position: absolute; top: 0` (no suma altura al flujo). La altura real de la sección depende únicamente del papel de carta en su posición de lectura y sus márgenes (`pt`/`pb`), evitando bloques vacíos antes de la galería.
  - **Entrada → apertura al bajar → lectura:** Las dos mitades del edificio invertido (`clip-path: inset(0 50% 0 0)` e `inset(0 0 0 50%)`) se separan hacia los lados como alas (`0 → ±19%` desktop / `±28%` móvil) mientras la carta asciende suavemente a su posición natural (`y: 0`).
  - **Movimiento reducido (`prefers-reduced-motion`):** La sección se muestra directamente en su estado abierto final (alas abiertas y carta en `y: 0`).

## 04 · Galería: carrusel horizontal — ✅ Implementado
- **Archivo:** `src/sections/GallerySection.tsx`
- **Comportamiento:**
  - **Anterior ↔ foto activa ↔ siguiente:** Al avanzar o retroceder se actualizan la foto central, las dos vistas laterales y la leyenda de la foto activa con una transición horizontal direccional sutil en GSAP.
  - **Marcos y fondo fijos:** El fondo radial gris y los tres marcos distintos por posición (negro central `marco Foto.webp`, dorado ovalado izquierdo `marco_circular.webp`, dorado botánico derecho `marco_texto.webp`) permanecen fijos; solo cambia el contenido dentro de los encuadres.
  - **Accesibilidad y táctil:** Navegación por clic en los marcos laterales, botones `Anterior` / `Siguiente` en móvil, flechas del teclado (`ArrowLeft` / `ArrowRight`) dentro de la región `carrusel`, y gesto horizontal táctil (`touch-pan-y`, umbral `|dx| > 45px` y `|dx| > |dy| * 1.2`) **sin bloquear el desplazamiento vertical de la página**.
- *Por confirmar en iteración final:* orden definitivo de fotos, si se desean botones visibles adicionales en escritorio y comportamiento en extremos (actualmente circular infinito).

## 05 · Escena final: respuesta interactiva — ✅ Implementado
- **Archivo:** `src/sections/MessageSection.tsx`
- **Comportamiento:**
  - **Globo y pintura fijos** (sin animaciones de entrada ni scroll).
  - **Sin respuesta → Sí / No / Tal vez:** Tres controles tipo `radio` (`role="radiogroup"`) de selección única que inician sin marcar.
  - Toda la fila responde a clic/toque y teclado (`ArrowUp/Down/Left/Right`, `Home`, `End`, `Espacio`, `Enter`) con `tabIndex` rotativo y foco visible.
  - **Indicador que no depende solo del color:** Al seleccionar, el círculo se rellena y muestra un icono de verificación `✓`, la fila adquiere un fondo suave y el texto se subraya.
- *Por definir:* guardado, envío o cualquier confirmación posterior tras elegir una opción.

## 06 · Banda Sonora (Spotify Embed) — ✅ Implementado
- **Archivo:** `src/components/SoundtrackDrawer.tsx` + `src/components/SpotifyEmbed.tsx`
- Cajón flotante discreto en la esquina inferior derecha (`♪ BANDA SONORA +`) que despliega el `<iframe>` oficial de Spotify sin interferir con el flujo de las cinco secciones.
