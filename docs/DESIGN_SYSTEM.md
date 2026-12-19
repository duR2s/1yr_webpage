# Sistema de Diseño · Una noche nuestra ("Tuyo")

Especificación visual extraída directamente vía Figma MCP de los frames:
- **Arte final de escritorio:** `Una noche nuestra · Escritorio con arte` (`#65:2`)
- **Wireframe estructural y retícula:** `Una noche nuestra · Wireframe de estructura` (`#58:2`)
- **Componentes complementarios:** `Reproductor abierto` (`#2:195`) e `Invitación abierta` (`#2:206`)

---

## 1. Retícula y Layout Base

- **Ancho de diseño (Desktop):** `1440px` (fondos *full-bleed* al 100% del viewport, contenedor central de `1248px`).
- **Sistema de columnas:** `12 columnas` de `82px`, medianil (*gutter*) de `24px`, márgenes laterales de `96px`.
- **Alturas de referencia por sección (Desktop):**
  1. **Portada (`#65:3`):** `900px` (+ transición de nubes superpuesta de `270px` en `y: 764px`).
  2. **Contador (`#65:11`):** `750px`
  3. **La carta (`#65:28`):** altura dinámica (`hug` + tramo de scroll para apertura de edificio invertido `520px` + papel `346px` de ancho + fundido inferior de `264px`).
  4. **Galería (`#65:40`):** `1024px`
  5. **Escena del mensaje (`#77:27`):** `1184px` (horizonte pictórico a `800px`, fundido superior de `168px`).

---

## 2. Tipografías (Google Fonts)

Todas las fuentes utilizadas en el diseño están disponibles en Google Fonts con peso `Regular (400)`:

| Familia | Rol en la página | Tamaños en Desktop (`1440px`) |
| :--- | :--- | :--- |
| **Pinyon Script** | Caligrafía monumental y títulos románticos | `570px / 575px` (`"Tuyo"` en Portada)<br>`64px` (`"Galería"`) |
| **Castoro Titling** | Subtítulos clásicos versales | `24px / 33px` (`"Más de un año enamorado"`)<br>`36px / 51px` (`"Juntos desde"`)<br>`22px` (Título de foto activa en Galería) |
| **Junge** | Numerales editoriales del contador | `160px / 171px` (`335`, `14`, `32`, `09`) |
| **Bentham** | Cuerpo literario, etiquetas de tiempo y opciones | `36px / 48px` (`DÍAS`, `HORAS`, `MIN`, `SEG`)<br>`29px / 38px` (Título de la carta)<br>`21px / 30px` (Cuerpo del poema, `paragraphSpacing: 14px`)<br>`20px` (Descripción de foto en Galería)<br>`34px / 41px` (`Sí`, `No`, `Tal vez`) |
| **Inter** | UI contemporánea (Globo de WhatsApp) | `43px / 57px` (Mensaje principal)<br>`27px` (Hora `"21:00"`) |
| **IBM Plex Mono** *(opcional UI)* | Micro-etiquetas del cajón de música / modales (`#2:195`) | `10px–13px` Medium (`500`) |

> **Escalado responsivo:** En código se utilizan funciones `clamp(...)` para que tamaños monumentales como `570px` (`"Tuyo"`) y `160px` (dígitos del contador) mantengan la proporción exacta a `1440px` y escalen con elegancia en pantallas portátiles y móviles.

---

## 3. Paleta de Colores y Superficies

### Textos y Tintas
- `--color-ivory-bright`: `#FEFCE8` — Subtítulo de portada (`"Más de un año enamorado"`).
- `--color-ivory-warm`: `#FFF9E8` — Dígitos y encabezados del contador (`"Juntos desde"`).
- `--color-script-veil`: `rgba(235, 223, 234, 0.20)` — Caligrafía traslúcida `"Tuyo"`.
- `--color-ink-sepia`: `#33291F` — Tinta sobre papel en `La carta` y opciones `Sí / No / Tal vez`.
- `--color-ink-gallery`: `#1A1714` — Títulos y subtítulos sobre fondo claro en `Galería`.
- `--color-whatsapp-ink`: `#111B21` — Texto del mensaje de WhatsApp.
- `--color-whatsapp-meta`: `#465C57` — Hora `"21:00"` del mensaje.
- `--color-whatsapp-check`: `#00699C` — Doble check de lectura (`✓✓`).

### Papelería, Cristal (Glassmorphism) y Acentos
- **Papel crema (`La carta` y tarjeta de respuestas):**
  - Fondo: `#F9F0D9`
  - Borde (`1px`): `#E6D4A6`
  - Sombra en `La carta`: `0px 10px 28px rgba(23, 59, 82, 0.18)`
- **Tarjeta exterior del Contador (Glassmorphism):**
  - Fondo: `rgba(22, 47, 39, 0.05)` + `backdrop-filter: blur(12px)`
  - Borde (`1px`): `rgba(255, 249, 232, 0.58)`
  - Radio: `22px`
- **Cápsulas individuales de unidades (`DÍAS`, `HORAS`, `MIN`, `SEG`):**
  - Fondo: `rgba(14, 34, 28, 0.39)` + `backdrop-filter: blur(8px)`
  - Borde (`1px`): `rgba(255, 249, 232, 0.37)`
  - Radio: `32px`
- **Burbuja de WhatsApp:**
  - Fondo: `#D9FDD3`, radio `36px`, punta inferior derecha del mismo tono.
- **Acento terracota (Selectores radio `24×24px`):**
  - Trazo (`2px`): `#A23E2B`
- **Cajón flotante de música (Soundtrack / Spotify):**
  - Verde bosque profundo: `#27362D` / `#354539`, texto crema `#F4EDDB`, borde `#6C7564`.

### Fondos y Gradientes de Transición
- **Niebla de nubes (`Portada` → `Contador`):**
  `linear-gradient(180deg, rgba(255,255,255,0) 0%, #FFFFFF 12%, #FFFFFF 66%, rgba(255,255,255,0.63) 85%, rgba(255,255,255,0) 100%)`
- **Cielo de `La carta`:**
  `linear-gradient(180deg, #4196D3 53%, #96B5D2 100%)`
- **Fondo de estudio en `Galería`:**
  `radial-gradient(circle at 50% 50%, #FFFFFF 0%, #A4A4A4 100%)`
