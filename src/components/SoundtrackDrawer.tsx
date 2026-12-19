import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Disc3,
  Pause,
  Play,
  SkipBack,
  SkipForward,
} from 'lucide-react';
import { siteContent } from '@/data/content';

interface SpotifyEmbedController {
  play: () => void;
  pause: () => void;
  togglePlay: () => void;
  restart: () => void;
  loadUri: (uri: string) => void;
  destroy?: () => void;
  addListener: (
    event: 'ready' | 'playback_update',
    cb: (data: {
      data: { isPaused?: boolean; playingURI?: string };
    }) => void,
  ) => void;
}

interface SpotifyIFrameAPI {
  createController: (
    element: HTMLElement,
    options: { uri: string; width?: string | number; height?: string | number },
    callback: (controller: SpotifyEmbedController) => void,
  ) => void;
}

declare global {
  interface Window {
    onSpotifyIframeApiReady?: (api: SpotifyIFrameAPI) => void;
    __spotifyIframeApi?: SpotifyIFrameAPI;
  }
}

interface TrackInfo {
  title: string;
  artist: string;
}

function spotifyUriToUrl(uri: string): string | null {
  const parts = uri.split(':');
  if (parts.length >= 3 && parts[0] === 'spotify') {
    return `https://open.spotify.com/${parts[1]}/${parts[2]}`;
  }
  if (uri.startsWith('http')) return uri;
  return null;
}

function parseTrackAndArtist(
  rawTitle?: string,
  rawAuthor?: string,
): TrackInfo {
  const cleanTitle = rawTitle?.trim() || '';
  const cleanAuthor = rawAuthor?.trim() || '';

  if (cleanTitle && cleanAuthor) {
    return { title: cleanTitle, artist: cleanAuthor };
  }

  const songByMatch = cleanTitle.match(
    /^(.+?)\s+-\s+(?:song(?:\s+and\s+lyrics)?\s+by|canción\s+y\s+letra\s+de)\s+(.+)$/i,
  );
  if (songByMatch) {
    return {
      title: songByMatch[1].trim(),
      artist: songByMatch[2].trim(),
    };
  }

  const dashParts = cleanTitle.split(/\s+[·–-]\s+/);
  if (dashParts.length >= 2) {
    return {
      title: dashParts[0].trim(),
      artist: dashParts.slice(1).join(' · ').trim(),
    };
  }

  return {
    title: cleanTitle || siteContent.soundtrack.initialTrackTitle,
    artist: cleanAuthor || siteContent.soundtrack.initialArtist,
  };
}

/**
 * Cápsula flotante con estética liquid glass centrada en el borde inferior.
 * - Carátula cuadrada redondeada de la playlist.
 * - Nombre de la canción actual y del artista.
 * - Controles básicos: Atrás · Play/Pausa · Adelantar.
 */
export function SoundtrackDrawer({
  isHidden = false,
  autoPlay = false,
}: {
  isHidden?: boolean;
  autoPlay?: boolean;
} = {}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [apiFailed, setApiFailed] = useState(false);
  const [trackIndex, setTrackIndex] = useState(0);
  const [playingUri, setPlayingUri] = useState<string>(
    siteContent.soundtrack.playlistUri,
  );

  // Carátula fija de la playlist (por oEmbed público o imagen local en assets/images)
  const [playlistCoverUrl, setPlaylistCoverUrl] = useState<string | undefined>(
    siteContent.soundtrack.coverImage,
  );

  // Nombre de la canción actual y artista
  const [trackInfo, setTrackInfo] = useState<TrackInfo>({
    title: siteContent.soundtrack.initialTrackTitle,
    artist: siteContent.soundtrack.initialArtist,
  });

  const embedHostRef = useRef<HTMLDivElement>(null);
  const controllerRef = useRef<SpotifyEmbedController | null>(null);
  const autoPlayedRef = useRef(false);
  const trackCacheRef = useRef<Map<string, TrackInfo>>(new Map());

  // 1. Obtener carátula de la playlist vía oEmbed
  useEffect(() => {
    let cancelled = false;
    const oembedUrl = `https://open.spotify.com/oembed?url=${encodeURIComponent(
      siteContent.soundtrack.playlistUrl,
    )}`;

    fetch(oembedUrl)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { thumbnail_url?: string } | null) => {
        if (cancelled || !data?.thumbnail_url) return;
        setPlaylistCoverUrl(data.thumbnail_url);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  // 2. Actualizar nombre de canción y artista cuando cambia playingUri
  useEffect(() => {
    const manualMatch = siteContent.soundtrack.tracks.find(
      (t) => t.uri === playingUri,
    );
    if (manualMatch) {
      setTrackInfo({ title: manualMatch.title, artist: manualMatch.artist });
      return;
    }

    const cached = trackCacheRef.current.get(playingUri);
    if (cached) {
      setTrackInfo(cached);
      return;
    }

    const entityUrl = spotifyUriToUrl(playingUri);
    if (!entityUrl) return;

    let cancelled = false;
    const oembedUrl = `https://open.spotify.com/oembed?url=${encodeURIComponent(
      entityUrl,
    )}`;

    fetch(oembedUrl)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { title?: string; author_name?: string } | null) => {
        if (cancelled || !data) return;
        const parsed = parseTrackAndArtist(data.title, data.author_name);
        trackCacheRef.current.set(playingUri, parsed);
        setTrackInfo(parsed);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [playingUri]);

  // 3. Cargar Spotify Embed iFrame API
  useEffect(() => {
    const host = embedHostRef.current;
    if (!host) return;

    let mounted = true;

    const mountController = (api: SpotifyIFrameAPI) => {
      if (!mounted || controllerRef.current) return;
      api.createController(
        host,
        {
          uri: siteContent.soundtrack.playlistUri,
          width: '100%',
          height: 352,
        },
        (controller) => {
          if (!mounted) {
            controller.destroy?.();
            return;
          }
          controllerRef.current = controller;
          controller.addListener('ready', () => {
            if (mounted) setIsReady(true);
          });
          controller.addListener('playback_update', (e) => {
            if (!mounted) return;
            const payload = e?.data;
            if (!payload) return;
            if (typeof payload.isPaused === 'boolean') {
              setIsPlaying(!payload.isPaused);
            }
            if (payload.playingURI) {
              setPlayingUri((prev) =>
                prev === payload.playingURI ? prev : payload.playingURI!,
              );
            }
          });
        },
      );
    };

    if (window.__spotifyIframeApi) {
      mountController(window.__spotifyIframeApi);
    } else {
      const prevReady = window.onSpotifyIframeApiReady;
      window.onSpotifyIframeApiReady = (api) => {
        window.__spotifyIframeApi = api;
        prevReady?.(api);
        mountController(api);
      };

      const existingScript = document.querySelector<HTMLScriptElement>(
        'script[src="https://open.spotify.com/embed/iframe-api/v1"]',
      );
      if (!existingScript) {
        const script = document.createElement('script');
        script.src = 'https://open.spotify.com/embed/iframe-api/v1';
        script.async = true;
        script.onerror = () => {
          if (mounted) setApiFailed(true);
        };
        document.body.appendChild(script);
      }
    }

    return () => {
      mounted = false;
      controllerRef.current?.destroy?.();
      controllerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!autoPlay || !isReady || autoPlayedRef.current) return;
    autoPlayedRef.current = true;
    try {
      controllerRef.current?.play();
    } catch {
      // Algunos navegadores bloquean el autoplay en iframes de terceros
    }
  }, [autoPlay, isReady]);

  const handleTogglePlay = () => {
    const ctrl = controllerRef.current;
    if (ctrl && isReady) {
      ctrl.togglePlay();
    } else {
      setIsOpen(true);
    }
  };

  const handlePrev = () => {
    const ctrl = controllerRef.current;
    const tracks = siteContent.soundtrack.tracks;
    if (ctrl && tracks.length > 0) {
      const prevIdx = (trackIndex - 1 + tracks.length) % tracks.length;
      setTrackIndex(prevIdx);
      ctrl.loadUri(tracks[prevIdx].uri);
      ctrl.play();
      return;
    }
    if (ctrl && isReady) {
      ctrl.restart();
    } else {
      setIsOpen(true);
    }
  };

  const handleNext = () => {
    const ctrl = controllerRef.current;
    const tracks = siteContent.soundtrack.tracks;
    if (ctrl && tracks.length > 0) {
      const nextIdx = (trackIndex + 1) % tracks.length;
      setTrackIndex(nextIdx);
      ctrl.loadUri(tracks[nextIdx].uri);
      ctrl.play();
      return;
    }
    setIsOpen(true);
  };

  return (
    <aside
      aria-label="Reproductor de banda sonora"
      aria-hidden={isHidden}
      className={`fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 flex-col items-center sm:bottom-6 ${
        isHidden
          ? 'pointer-events-none translate-y-[180%] opacity-0 transition-all duration-450 ease-[cubic-bezier(0.55,0,1,0.45)]'
          : 'pointer-events-auto translate-y-0 opacity-100 transition-all duration-550 ease-[cubic-bezier(0.22,1,0.36,1)]'
      }`}
    >
      {/* Cajón expandido (siempre montado para que la música no se corte al minimizar) */}
      <div
        className={`liquid-glass-capsule mb-2.5 w-[min(360px,calc(100vw-2rem))] overflow-hidden rounded-[24px] p-3 text-white transition-all duration-300 ${
          isOpen
            ? 'pointer-events-auto translate-y-0 opacity-100'
            : 'pointer-events-none invisible absolute bottom-full translate-y-3 opacity-0'
        }`}
      >
        <div className="mb-2 flex items-center justify-between px-1">
          <span
            className="truncate pr-2 font-sans text-[12px] font-medium text-white/95"
            style={{ textShadow: '0 1px 3px rgba(0, 0, 0, 0.35)' }}
          >
            {trackInfo.title} · {trackInfo.artist}
          </span>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            aria-label="Minimizar reproductor"
            className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/30 bg-white/10 text-white/90 transition-colors hover:bg-white/25"
          >
            <ChevronDown className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="overflow-hidden rounded-[12px] bg-black/25">
          {apiFailed ? (
            <iframe
              data-testid="embed-iframe"
              title={`${trackInfo.title} - ${trackInfo.artist}`}
              style={{ borderRadius: '12px' }}
              src={siteContent.soundtrack.spotifyEmbedSrc}
              width="100%"
              height="352"
              frameBorder="0"
              allowFullScreen
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              loading="lazy"
              className="block w-full"
            />
          ) : (
            <div ref={embedHostRef} className="min-h-[352px] w-full" />
          )}
        </div>
      </div>

      {/* Cápsula liquid glass fija en el borde inferior con carátula cuadrada redondeada */}
      <div className="liquid-glass-capsule flex items-center gap-3 rounded-[20px] py-2 pr-2.5 pl-2 text-white">
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          aria-label={isOpen ? 'Ocultar lista de Spotify' : 'Ver lista de Spotify'}
          className="flex cursor-pointer items-center gap-2.5 rounded-xl pr-1 text-left transition-opacity hover:opacity-90"
        >
          {/* Carátula cuadrada redondeada de la playlist */}
          <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-[10px] border border-white/35 bg-black/30 shadow-inner">
            {playlistCoverUrl ? (
              <img
                src={playlistCoverUrl}
                alt="Carátula de la playlist"
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <Disc3 className="h-4 w-4 text-white/85" />
              </div>
            )}
          </div>

          {/* Nombre de la canción actual y artista */}
          <div className="flex max-w-[140px] flex-col sm:max-w-[180px]">
            <span
              className="truncate font-sans text-[12px] leading-tight font-medium text-white"
              style={{ textShadow: '0 1px 3px rgba(0, 0, 0, 0.4)' }}
            >
              {trackInfo.title}
            </span>
            <span
              className="truncate font-sans text-[11px] leading-tight text-white/75"
              style={{ textShadow: '0 1px 3px rgba(0, 0, 0, 0.35)' }}
            >
              {trackInfo.artist}
            </span>
          </div>
        </button>

        {/* Controles básicos: Atrás · Play/Pausa · Adelantar */}
        <div className="flex items-center gap-1 border-l border-white/25 pl-2">
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Anterior / Reiniciar pista"
            title="Anterior / Reiniciar"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-white/85 transition-colors hover:bg-white/20 hover:text-white"
          >
            <SkipBack className="h-3.5 w-3.5 fill-current" />
          </button>

          <button
            type="button"
            onClick={handleTogglePlay}
            aria-label={isPlaying ? 'Pausar' : 'Reproducir'}
            title={isPlaying ? 'Pausar' : 'Reproducir'}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/40 bg-white/25 text-white shadow-sm transition-transform hover:scale-105 hover:bg-white/35 active:scale-95"
          >
            {isPlaying ? (
              <Pause className="h-3.5 w-3.5 fill-current" />
            ) : (
              <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
            )}
          </button>

          <button
            type="button"
            onClick={handleNext}
            aria-label="Adelantar / Ver lista"
            title="Siguiente / Ver playlist"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-white/85 transition-colors hover:bg-white/20 hover:text-white"
          >
            <SkipForward className="h-3.5 w-3.5 fill-current" />
          </button>

          <button
            type="button"
            onClick={() => setIsOpen((prev) => !prev)}
            aria-label={isOpen ? 'Minimizar' : 'Expandir playlist'}
            className="ml-0.5 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-white/75 transition-colors hover:bg-white/15 hover:text-white"
          >
            {isOpen ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronUp className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>
    </aside>
  );
}
