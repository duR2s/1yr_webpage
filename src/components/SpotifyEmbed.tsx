import { useMemo } from 'react';

export type SpotifyEmbedSize = 'compact' | 'normal';
export type SpotifyEmbedTheme = 'dark' | 'default';

export interface SpotifyEmbedProps {
  /** URL de Spotify (https://open.spotify.com/...) o URI (spotify:playlist:...) */
  source: string;
  /** Altura del reproductor: compact (152px) o normal (352px) */
  size?: SpotifyEmbedSize;
  /** Tema visual del widget embebido */
  theme?: SpotifyEmbedTheme;
  /** Título accesible para el iframe */
  title?: string;
  className?: string;
}

const VALID_TYPES = new Set(['track', 'album', 'playlist', 'episode', 'show', 'artist']);

function toSpotifyEmbedUrl(source: string, theme: SpotifyEmbedTheme): string | null {
  const trimmed = source.trim();
  if (!trimmed) return null;

  let type: string | null = null;
  let id: string | null = null;

  // Formato URI: spotify:playlist:37i9dQZF1DXcBWIGoYBM5M
  if (trimmed.startsWith('spotify:')) {
    const parts = trimmed.split(':');
    if (parts.length >= 3 && VALID_TYPES.has(parts[1])) {
      type = parts[1];
      id = parts[2];
    }
  } else {
    try {
      const parsed = new URL(trimmed);
      if (!parsed.hostname.endsWith('spotify.com')) return null;

      const segments = parsed.pathname.split('/').filter(Boolean);
      const startIndex = segments[0] === 'embed' ? 1 : segments[0]?.startsWith('intl-') ? 1 : 0;
      const candidateType = segments[startIndex];
      const candidateId = segments[startIndex + 1];

      if (candidateType && candidateId && VALID_TYPES.has(candidateType)) {
        type = candidateType;
        id = candidateId;
      }
    } catch {
      return null;
    }
  }

  if (!type || !id) return null;

  const params = new URLSearchParams({ utm_source: 'generator' });
  if (theme === 'dark') {
    params.set('theme', '0');
  }

  return `https://open.spotify.com/embed/${type}/${id}?${params.toString()}`;
}

export function SpotifyEmbed({
  source,
  size = 'normal',
  theme = 'dark',
  title = 'Reproductor de Spotify',
  className = '',
}: SpotifyEmbedProps) {
  const embedUrl = useMemo(() => toSpotifyEmbedUrl(source, theme), [source, theme]);
  const height = size === 'compact' ? 152 : 352;

  if (!embedUrl) {
    return (
      <div
        className={`flex items-center justify-center rounded-2xl border border-white/10 bg-white/5 p-6 text-sm text-neutral-400 ${className}`}
        style={{ minHeight: height }}
      >
        Configura una URL válida de Spotify (playlist, track o álbum) para mostrar el reproductor.
      </div>
    );
  }

  return (
    <div className={`overflow-hidden rounded-2xl ${className}`}>
      <iframe
        title={title}
        src={embedUrl}
        width="100%"
        height={height}
        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
        loading="lazy"
        className="block w-full border-0"
      />
    </div>
  );
}
