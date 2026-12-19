# Integración de Spotify Embed (`<iframe>`)

Para reproducir música o una playlist sin necesidad de backend ni autenticación OAuth, el proyecto incluye el componente reutilizable [`src/components/SpotifyEmbed.tsx`](../src/components/SpotifyEmbed.tsx).

---

## Uso del componente

```tsx
import { SpotifyEmbed } from '@/components/SpotifyEmbed';

// Modo compacto (152px de alto)
<SpotifyEmbed
  source="https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M"
  size="compact"
  theme="dark"
  title="Nuestra playlist"
/>

// Modo completo (352px de alto, ideal para mostrar varias canciones de una playlist)
<SpotifyEmbed
  source="spotify:playlist:37i9dQZF1DXcBWIGoYBM5M"
  size="normal"
  theme="dark"
/>
```

---

## Formatos soportados en `source`

El componente normaliza automáticamente cualquiera de estos formatos hacia `https://open.spotify.com/embed/<tipo>/<id>`:

- URLs estándar: `https://open.spotify.com/track/<id>`, `.../playlist/<id>`, `.../album/<id>`, `.../episode/<id>`, `.../show/<id>`, `.../artist/<id>`
- URLs con prefijo de idioma: `https://open.spotify.com/intl-es/track/<id>`
- URLs que ya son de embed: `https://open.spotify.com/embed/playlist/<id>`
- URIs de Spotify: `spotify:playlist:<id>`, `spotify:track:<id>`, etc.

También puedes centralizar la URL en `.env` usando `VITE_SPOTIFY_URL` (referenciada desde `src/data/content.ts`).

---

## Opciones visuales

| Prop | Valores | Descripción |
| :--- | :--- | :--- |
| `size` | `'compact'` (152px) \| `'normal'` (352px) | Controla la altura recomendada por Spotify |
| `theme` | `'dark'` \| `'default'` | `'dark'` aplica `theme=0` (oscuro); `'default'` usa el color dominante de la portada |
| `title` | `string` | Texto accesible del `<iframe>` |
| `className` | `string` | Clases Tailwind adicionales en el contenedor |

---

## Consideraciones y limitaciones conocidas

- **Reproducción completa vs preview de 30s:** Si el visitante tiene sesión iniciada en Spotify en el mismo navegador, podrá reproducir pistas completas; de lo contrario, Spotify reproduce avances de 30 segundos.
- **Autoplay:** Los navegadores modernos bloquean la reproducción automática con audio dentro de iframes hasta que exista interacción directa del usuario.
- **Lazy loading:** El `<iframe>` incluye `loading="lazy"` para no penalizar la carga inicial de la página ni competir con la inicialización de Three.js/GSAP.
- **Control externo (opcional):** Si más adelante deseas pausar/controlar el reproductor o reaccionar a eventos de reproducción desde React/GSAP, se puede integrar la [Spotify Embed iFrame API](https://developer.spotify.com/documentation/embeds/references/iframe-api) (sigue siendo 100% frontend).
