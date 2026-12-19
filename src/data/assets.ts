/**
 * Registro dinámico de imágenes locales en src/assets/images/.
 * Usa import.meta.glob para tolerar cambios de nombre (por ejemplo ':' o espacios)
 * y detectar automáticamente nuevos assets conforme se suban a la carpeta.
 */
const imageModules = import.meta.glob<string>(
  '../assets/images/**/*.{webp,png,jpg,jpeg,avif,svg}',
  { eager: true, import: 'default' },
);

function findAsset(...candidates: string[]): string | undefined {
  for (const candidate of candidates) {
    const normalized = candidate.toLowerCase();
    for (const [fullPath, url] of Object.entries(imageModules)) {
      const filename = fullPath.split('/').pop()?.toLowerCase() ?? '';
      if (filename === normalized || filename.includes(normalized)) {
        return url;
      }
    }
  }
  return undefined;
}

export const visualAssets = {
  /** Cielo azul con nubes (Portada + fondo superior de Contador) */
  skyClouds: findAsset(
    'fondo_nubes.webp',
    'cielo',
    'gemini_generated_image_71d774362db16e66.jpeg',
  ),
  /** El Beso de Gustav Klimt sin fondo */
  klimtKiss: findAsset('beso_cut.webp', 'beso'),
  /** Nube individual transparente para la transición entre Portada y Contador */
  cloudCutout: findAsset('nube.webp', 'nube.png', 'cloud'),
  /** Arboleda de Klimt con transparencia en copa superior */
  groveAvenue: findAsset('avenue_to_schloss.webp', 'arboleda', 'avenue'),
  /** Pabellón de la Secesión de Viena (invertido 180° en La Carta) */
  secessionBuilding: findAsset(
    'edificio_art_nouveau.webp',
    'art_nouveau',
    'nouveau',
  ),
  /** Mural inferior de La Carta (Altar de Dionisio) */
  dionysusAltarMural: findAsset(
    'mural_altar_dionisio.webp',
    'mural_altar_dionisio',
  ),
  /** Marcos ornamentales de la Galería (src/assets/images/frames/) */
  frameLeftGoldOval: findAsset('marco_circular.webp'),
  frameCenterBlackRect: findAsset('marco_foto.webp', 'marco foto.webp'),
  frameRightGoldCrest: findAsset('marco_texto.webp'),
  frameGoldArch: findAsset('marco_semicircular.webp', 'semicircular'),
  frameVintage2: findAsset('2.webp'),
  frameVintage3: findAsset('3__download_premium.webp'),
  frameVintage4: findAsset('4__pinterest_pin.webp'),
  frameVintage5: findAsset('5__luxury_fashion.webp'),
  frameVintage9: findAsset('9__vintage_butterfly.webp'),
  frameVintage10: findAsset('10__pinterest_pin.webp'),
  frameVintage11: findAsset('11__pinterest_pin.webp'),
  frameVintage12: findAsset('12__pinterest_pin.webp'),
  frameVintage13: findAsset('13__frames.webp'),
  frameVintage14: findAsset('14__pinterest_pin.webp'),
  /** Fotografías del carrusel de Galería (se conectan en cuanto las subas) */
  galleryPhoto1: findAsset('galeria_01', 'foto_01', 'foto1'),
  galleryPhoto2: findAsset('galeria_02', 'foto_02', 'foto2'),
  galleryPhoto3: findAsset('galeria_03', 'foto_03', 'foto3'),
  galleryPhoto4: findAsset('galeria_04', 'foto_04', 'foto4'),
  galleryPhoto5: findAsset('galeria_05', 'foto_05', 'foto5'),
  /** Escena final del mensaje: fondo unificado + figura sentada en la colina */
  paintedSkyCanvas: findAsset('fondo_seccion_mensaje.webp', 'fondo_seccion_mensaje'),
  seatedManHill: findAsset('hombre_sentado.webp', 'hombre_sentado'),
  /** Carátula opcional de la playlist en src/assets/images/ */
  playlistCover: findAsset('playlist_cover', 'caratula', 'portada_playlist'),
  /** Imágenes de reacción de la escena final (src/assets/images/reactions/) */
  reactionNo: findAsset('reaction_no.webp'),
  reactionMaybe: findAsset('reaction_tal_vez.webp'),
  reactionYes: findAsset('reaction_si.webp'),
} as const;
