# Inventario y Estado de Assets

Control de recursos gráficos necesarios según el diseño en Figma (`#65:2`) frente a los archivos actualmente presentes en `src/assets/images/` (sin descargar imágenes automáticamente desde Figma).

---

## 1. Assets YA detectados en `src/assets/images/` ✅

| Archivo actual | Sección destino | Rol identificado | Observación técnica |
| :--- | :--- | :--- | :--- |
| `Gemini_Generated_Image_71d774362db16e66.jpeg` | `01 Portada` y `02 Contador` | Cielo azul con nubes de fondo continuo | Listo y conectado |
| `beso_cut.webp` | `01 Portada` | *El Beso* de Klimt sin fondo (plano posterior + recorte frontal sobre `"Tuyo"`) | Listo y conectado |
| `Avenue_to_Schloss.webp` | `02 Contador` | Arboleda de Klimt con transparencia en copa superior | Listo y conectado |
| `edificio_art_nouveau.webp` | `03 La carta` | Pabellón de la Secesión de Viena (se invierte 180° y se divide en 2 mitades al hacer scroll) | Listo, renombrado y conectado |
| `marco_circular.webp` | `04 Galería` | Marco ovalado dorado izquierdo (*Foto anterior*) | Listo y conectado |
| `marco Foto.webp` | `04 Galería` | Marco rectangular negro central (*Foto principal*) | *(Opcional)* Renombrar a `marco_foto.webp` para evitar espacios |
| `marco_texto.webp` | `04 Galería` | Marco ovalado dorado derecho (*Foto siguiente*) | Listo y conectado |
| `Gemini_Generated_Image_402293fefc275a31.jpeg` | `05 Escena del mensaje` | Textura pictórica clara del cielo de fondo | Listo y conectado |
| `hombre_sentado.webp` | `05 Escena del mensaje` | Pintura del hombre sentado en la colina con cielo transparente | Listo y conectado |

---

## 2. Assets y datos PENDIENTES por subir / confirmar 📋

1. **Nube recortada con transparencia (`nube.webp` o `nube.png`)**
   - **Dónde se usa:** Transición entre `01 Portada` y `02 Contador` (`Nube 1` a la izquierda y `Nube 2` a la derecha en `#65:70`).
   - *Estado actual en código:* Se dejó una bruma suave en CSS/gradiente como respaldo hasta que subas el PNG/WebP de la nube.
2. **Fotografías reales para la `04 Galería` (mínimo 3 fotos, ideal `.webp` verticales)**
   - Ejemplos sugeridos de nombre en `src/assets/images/`:
     - `galeria_01.webp` (*"El café que se hizo tarde"*)
     - `galeria_02.webp` (*"El camino de vuelta"*)
     - `galeria_03.webp` (*"Un brindis cualquiera"*)
   - *(Puedes agregar más de 3 si quieres un carrusel más largo; el componente soporta `N` fotos).*
   - *Estado actual en código:* Se dejaron tarjetas artísticas placeholder cálidas para que puedas probar ya mismo el giro entre los 3 marcos.
3. ~~Texto de la guía `#81:2`~~ — ✅ Recibido e integrado en `docs/INTERACTION_FLOW.md` y en el código.
4. **Datos personales definitivos (editables en `src/data/content.ts`):**
   - Fecha/hora exacta para el contador `"Juntos desde"`.
   - Texto definitivo de `La carta` (si vas a cambiar *"Elegía, de Miguel Hernández"* por una carta propia).
   - URL de la canción o playlist de **Spotify**.
