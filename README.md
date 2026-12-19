# Una noche nuestra · "Tuyo" (`1yr_webpage`)

Experiencia web narrativa e interactiva **100% frontend (sin backend)** construida con **React 19 + Vite + TypeScript + Tailwind CSS v4**, animaciones de scroll con **GSAP (`ScrollTrigger`) + Lenis**, partículas ambientales en **Three.js** y banda sonora mediante **iframe de Spotify**.

---

## Recorrido de la página (Figma `#65:2`)

1. **Portada (`HeroSection`):** Cielo con cúmulos, subtítulo *"Más de un año enamorado"* y composición multicapa donde la caligrafía monumental `"Tuyo"` (`Pinyon Script`) se entrelaza entre planos de *El Beso* de Gustav Klimt, cerrando con una transición de nubes.
2. **Contador (`CounterSection`):** Continuación celeste tras *Avenue to Schloss Kammer Park* de Klimt y tarjeta glassmorphism con reloj progresivo en tiempo real (*"Juntos desde"*: `DÍAS`, `HORAS`, `MIN`, `SEG`).
3. **La Carta (`LetterSection`):** Pabellón de la Secesión de Viena invertido 180° que se divide por su eje central durante el scroll (`ScrollTrigger` + `scrub`) mientras la hoja de papel crema asciende hacia la abertura central.
4. **Galería (`GallerySection`):** Sala con iluminación radial y carrusel interactivo de tres marcos ornamentales (dos óvalos dorados laterales y un marco central Art Nouveau negro) con navegación por clic y teclado.
5. **Escena del Mensaje (`MessageSection`):** Paisaje al óleo con figura sentada en la colina, burbuja de WhatsApp (*"¿Nos vemos esta noche? Tengo algo que contarte."*) y tarjeta interactiva de respuesta (`Sí` / `No` / `Tal vez`).
6. **Banda Sonora (`SoundtrackDrawer`):** Cajón flotante discreto (`♪ BANDA SONORA`) que despliega el reproductor oficial de Spotify en cualquier momento del recorrido.

---

## Estructura del proyecto

```text
1yr_webpage/
├── docs/
│   ├── ARCHITECTURE.md      # Convenciones técnicas, GSAP, Lenis y WebGL
│   ├── ASSETS_CHECKLIST.md  # Inventario de assets subidos vs pendientes
│   ├── DESIGN_SYSTEM.md     # Colores, las 5 tipografías, superficies y retícula de Figma
│   ├── FIGMA_MCP.md         # Configuración y seguridad del MCP de Figma
│   ├── INTERACTION_FLOW.md  # Flujo narrativo y comportamiento por sección
│   ├── ROADMAP.md           # Plan de acción por fases
│   ├── SPOTIFY_EMBED.md     # Guía del componente iframe de Spotify
│   └── STACK.md             # Stack tecnológico y opciones de deploy estático
├── public/
│   └── models/              # Modelos 3D (.glb/.gltf) si se añaden más adelante
├── src/
│   ├── assets/
│   │   ├── images/          # Pinturas, recortes WebP, marcos y fotografías
│   │   ├── icons/
│   │   ├── fonts/
│   │   └── videos/
│   ├── components/
│   │   ├── SoundtrackDrawer.tsx
│   │   └── SpotifyEmbed.tsx
│   ├── data/
│   │   ├── assets.ts        # Resolución dinámica de imágenes locales (import.meta.glob)
│   │   └── content.ts       # Textos, fecha de aniversario, memorias y playlist
│   ├── hooks/
│   │   └── useSmoothScroll.ts
│   ├── lib/
│   │   └── gsap.ts
│   ├── scenes/
│   │   └── AmbientCanvas.tsx
│   ├── sections/
│   │   ├── HeroSection.tsx
│   │   ├── CounterSection.tsx
│   │   ├── LetterSection.tsx
│   │   ├── GallerySection.tsx
│   │   └── MessageSection.tsx
│   ├── styles/
│   │   └── index.css
│   ├── App.tsx
│   └── main.tsx
├── index.html
├── package.json
└── vite.config.ts
```

---

## Inicio rápido

```bash
npm install
npm run dev
```

---

## Índice de documentación

- [Sistema de Diseño (Colores, Tipografías y Retícula)](docs/DESIGN_SYSTEM.md)
- [Flujo Narrativo y Guía de Interacción](docs/INTERACTION_FLOW.md)
- [Inventario y Checklist de Assets](docs/ASSETS_CHECKLIST.md)
- [Plan de Acción / Roadmap](docs/ROADMAP.md)
- [Stack Tecnológico](docs/STACK.md)
- [Arquitectura y Convenciones](docs/ARCHITECTURE.md)
- [Figma MCP](docs/FIGMA_MCP.md)
- [Spotify Embed](docs/SPOTIFY_EMBED.md)
