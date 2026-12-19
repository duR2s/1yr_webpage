import { visualAssets } from './assets';

export type GalleryFrameVariant =
  | 'black-rect'
  | 'gold-crest'
  | 'gold-oval'
  | 'gold-arch'
  | 'vintage-2'
  | 'vintage-3'
  | 'vintage-4'
  | 'vintage-5'
  | 'vintage-9'
  | 'vintage-10'
  | 'vintage-11'
  | 'vintage-12'
  | 'vintage-13'
  | 'vintage-14';

export interface GalleryPhotoTransform {
  x: number;
  y: number;
  scale: number;
}

export interface GalleryMemory {
  id: string;
  title: string;
  description: string;
  image?: string;
  frame: GalleryFrameVariant;
  placeholderTone: string;
  transform?: GalleryPhotoTransform;
}

export type MessageChoice = 'Sí' | 'No' | 'Tal vez';

export const siteContent = {
  hero: {
    kicker: 'Más de un año enamorado',
    title: 'Tuyo',
  },

  counter: {
    heading: 'Juntos desde hace',
    /**
     * Fecha de inicio para el contador en vivo ("Juntos desde").
     * Edítala con su fecha y hora exacta (ISO 8601).
     */
    startDateIso: '2025-12-18T00:00:00-06:00',
    labels: {
      days: 'DÍAS',
      hours: 'HORAS',
      minutes: 'MIN',
      seconds: 'SEG',
    },
  },

  letter: {
    title: 'LUZ',
    paragraphs: [
      'Anduve en la vida preguntas haciendo,\nMuriendo de tedio, de tedio muriendo.',
      'Rieron los hombres de mi desvarío...\nEs grande la tierra! Se ríen... yo río...',
      'Escuché palabras; abundan palabras!\nUnas son alegres, otras son macabras.',
      'No pude entenderlas; pedí a las estrellas\nLenguaje más claro, palabras más bellas.',
      'Las dulces estrellas me dieron tu vida\nY encontré en tus ojos la verdad pedida.',
      'Oh tus ojos llenos de verdades tantas,\nTus ojos oscuros donde el orbe mido!\nSegura de todo me tiro a tus plantas:\nDescanso y olvido.',
    ],
  },

  gallery: {
    heading: 'Galería',
    memories: [] as GalleryMemory[],
  },

  messageScene: {
    lines: [
      'Perdón por tardar tanto, era más dificil de lo que creía o yo menos listo',
      '¿Me puedes perdonar, por favor?',
    ],
    timestamp: '21:00',
    options: ['Sí', 'No', 'Tal vez'] as readonly MessageChoice[],
  },

  soundtrack: {
    buttonLabel: 'Banda sonora',
    drawerTitle: 'Playlist',
    playlistUri: 'spotify:playlist:6bRCDWdVxdwaC1zkRSX9FK',
    playlistUrl: 'https://open.spotify.com/playlist/6bRCDWdVxdwaC1zkRSX9FK',
    spotifyEmbedSrc:
      import.meta.env.VITE_SPOTIFY_URL ??
      'https://open.spotify.com/embed/playlist/6bRCDWdVxdwaC1zkRSX9FK?utm_source=generator&si=cb5ea567335743b9',
    coverImage: visualAssets.playlistCover,
    /** Textos iniciales mientras carga la pista actual (o si la playlist es privada) */
    initialTrackTitle: 'Canción actual',
    initialArtist: 'Artista',
    /**
     * Opcional: mapeo de canciones (uri, title, artist) para mostrar el artista
     * exacto y permitir saltar entre pistas con Atrás/Adelantar.
     */
    tracks: [] as ReadonlyArray<{
      uri: string;
      title: string;
      artist: string;
    }>,
  },
} as const;
