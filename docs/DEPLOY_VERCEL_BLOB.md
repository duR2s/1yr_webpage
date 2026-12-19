# Despliegue en Vercel y Galería Persistente (Vercel Blob)

Guía para retomar y activar la carga persistente de recuerdos en la sección **Galería** cuando se despliegue el sitio en Vercel.

---

## 1. Arquitectura

El sitio sigue siendo mayormente estático (Vite + React), apoyado únicamente por una función serverless dentro del mismo repositorio y **Vercel Blob** para almacenar las imágenes (en formato **WebP**) y el índice JSON.

```text
Navegador (AddMemoryModal)
  1. Convierte la foto a .webp (máx. 1280px, calidad 0.84) con <canvas>
  2. Envía FormData → POST /api/memories
         │
         ▼
Vercel Serverless Function (api/memories.ts)
  1. Valida clave opcional (GALLERY_PASSCODE), tipo, peso (≤ 4 MB), marco y textos
  2. Sube la imagen a Vercel Blob → gallery/photos/<id>.webp
  3. Agrega el registro a gallery/memories.json (allowOverwrite: true)
         │
         ▼
Al recargar la página (GallerySection)
  GET /api/memories → lee gallery/memories.json y combina con content.ts
```

### Archivos involucrados

- [`api/memories.ts`](../api/memories.ts): endpoints `GET` y `POST` sobre `@vercel/blob`.
- [`src/lib/imageToWebp.ts`](../src/lib/imageToWebp.ts): redimensionado y conversión cliente a `.webp` (`convertImageToWebp`) + serialización para fallback local (`blobToDataUrl`).
- [`src/components/GalleryFrameArtwork.tsx`](../src/components/GalleryFrameArtwork.tsx): marcos reutilizables (`black-rect`, `gold-oval`, `gold-crest`) en tamaños `carousel`, `preview` y `thumb`.
- [`src/components/AddMemoryModal.tsx`](../src/components/AddMemoryModal.tsx): modal con vista previa en vivo, selector de marco, compresión a WebP y respaldo en `localStorage` cuando `/api/memories` no está disponible.
- [`src/sections/GallerySection.tsx`](../src/sections/GallerySection.tsx): carga recuerdos persistidos, combina con `siteContent.gallery.memories` y abre el modal desde el botón `+ Agregar recuerdo`.

---

## 2. Paso a paso para desplegar en Vercel

1. **Importar el repositorio en Vercel**
   - Framework Preset: **Vite**
   - Build Command: `npm run build` (ejecuta `tsc -b && vite build`)
   - Output Directory: `dist`
   - Vercel detecta automáticamente `api/memories.ts` como Serverless Function.

2. **Crear el Blob Store**
   - Dentro del proyecto en Vercel ir a **Storage → Create Database / Store → Blob**.
   - Vincular el store al proyecto (Production / Preview).
   - Vercel agregará automáticamente la variable de entorno **`BLOB_READ_WRITE_TOKEN`**.

3. ***(Opcional)* Proteger la subida con clave**
   - Ir a **Settings → Environment Variables**.
   - Agregar `GALLERY_PASSCODE` con la clave deseada.
   - Si existe, `POST /api/memories` responderá `401` con `requiresPasscode: true` y el modal mostrará automáticamente el campo **Clave de edición**.
   - Si no se define `GALLERY_PASSCODE`, cualquiera con el enlace podrá agregar recuerdos.

4. **Redesplegar**
   - Si agregaste `BLOB_READ_WRITE_TOKEN` o `GALLERY_PASSCODE` después del primer deploy, lanza un **Redeploy** para que las variables apliquen a la función serverless.

---

## 3. Desarrollo local

### Modo Vite normal (`npm run dev`)
`vite dev` no ejecuta funciones en `api/`. El sitio funciona sin errores:
- `GET /api/memories` y `POST /api/memories` detectan el `404` / respuesta no-JSON y usan **`localStorage`** con la clave:
  `gallery_local_memories_v1`
- Así puedes probar la conversión a WebP, la vista previa en vivo, la selección de marcos y la integración al carrusel.
- Los recuerdos locales solo existen en ese navegador y **no** se suben a Vercel Blob.

### Probar el endpoint real en local (`vercel dev`)
Si instalas la CLI de Vercel:
```bash
vercel link
vercel env pull .env.local
vercel dev
```
Con eso `GET` y `POST /api/memories` se ejecutarán contra tu Blob Store real.

---

## 4. Contrato de la API (`api/memories.ts`)

| Método | Ruta | Descripción |
| :--- | :--- | :--- |
| `GET` | `/api/memories` | Devuelve `{ memories: GalleryMemory[] }` leyendo `gallery/memories.json` (`Cache-Control: no-store`). Si el índice aún no existe, devuelve `[]`. |
| `POST` | `/api/memories` | Recibe `multipart/form-data` con `file` (`.webp`/imagen), `title`, `description`, `frame` y `passcode` opcional. Responde `201` con `{ memory }`. |

### Validaciones y límites
- **Peso máximo:** `4 MB` (`MAX_FILE_BYTES = 4 * 1024 * 1024`) — ya que el cliente comprime a WebP (`maxDimension: 1280`, `quality: 0.84`), las fotos suelen quedar entre `80 KB` y `300 KB`.
- **Tipo de archivo:** `image/*` (se almacena con `contentType: 'image/webp'` y extensión `.webp`).
- **Marcos válidos:** `black-rect`, `gold-oval`, `gold-crest`.
- **Título:** `1` a `120` caracteres.
- **Texto:** `1` a `320` caracteres.
- **Claves de error comunes:**
  - `401 { error: 'Clave incorrecta', requiresPasscode: true }` → falta o no coincide `GALLERY_PASSCODE`.
  - `500 { error: 'Falta configurar BLOB_READ_WRITE_TOKEN en Vercel.' }` → no está vinculado el Blob Store.

---

## 5. Rutas en Vercel Blob y moderación manual

- **Índice:** `gallery/memories.json`
- **Imágenes:** `gallery/photos/mem-<uuid>.webp`

Si en algún momento quieres borrar un recuerdo subido:
1. Abre **Storage → tu Blob Store → Browser** en Vercel.
2. Elimina la imagen `gallery/photos/mem-<id>.webp`.
3. Descarga/edita `gallery/memories.json` quitando el objeto con ese `id` y vuelve a subirlo sobrescribiendo la misma ruta.

---

## 6. Checklist rápido antes de publicar

- [ ] Blob Store creado y vinculado en Vercel (`BLOB_READ_WRITE_TOKEN` presente).
- [ ] `GALLERY_PASSCODE` configurada (si se quiere restringir la subida).
- [ ] Build verificado sin errores (`npm run build` / `tsc -b --noEmit`).
- [ ] Probar subir una foto desde móvil (verificar conversión a WebP y persistencia tras recargar).
- [ ] Verificar que la nueva foto aparece en el carrusel con su marco, título y descripción.
