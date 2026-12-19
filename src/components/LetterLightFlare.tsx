/**
 * Destello solar cálido (ámbar/anaranjado) fijo al borde superior de la pantalla (4 columnas centrales).
 * - Permanece pegado al borde superior (fixed top-0) durante toda la sección de La Carta.
 * - [data-letter="flare-exit"] se desvanece suavemente al salir de la sección y regresa al volver.
 * - [data-letter="flare"] aparece desde la mitad de la traslación de la carta y el edificio.
 */
export function LetterLightFlare() {
  return (
    <div
      data-letter="flare-exit"
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-1/2 z-30 w-[min(430px,88vw)] -translate-x-1/2 select-none will-change-transform sm:w-[416px]"
    >
      <div
        data-letter="flare"
        className="relative flex h-[200px] w-full items-start justify-center opacity-0 will-change-transform sm:h-[230px]"
      >
        {/* Resplandor ambiental cálido (más compacto y anaranjado) */}
        <div
          className="absolute -top-4 left-1/2 h-[210px] w-full -translate-x-1/2 sm:h-[240px]"
          style={{
            background:
              'radial-gradient(ellipse 52% 66% at 50% 6%, rgba(255, 245, 214, 0.88) 0%, rgba(255, 186, 82, 0.48) 36%, rgba(235, 132, 42, 0.16) 66%, transparent 88%)',
            mixBlendMode: 'screen',
          }}
        />

        {/* Rayos volumétricos descendentes en tonos naranja/dorado cálido */}
        <div
          className="absolute -top-4 left-1/2 h-[220px] w-[112%] -translate-x-1/2 opacity-85 sm:h-[250px]"
          style={{
            background:
              'repeating-conic-gradient(from 132deg at 50% 6%, rgba(255, 226, 168, 0.56) 0deg, rgba(255, 226, 168, 0.56) 2.5deg, transparent 5deg, transparent 11deg, rgba(255, 168, 76, 0.38) 14deg, transparent 19deg)',
            WebkitMaskImage:
              'radial-gradient(ellipse 52% 76% at 50% 6%, #000 0%, rgba(0,0,0,0.72) 46%, transparent 88%)',
            maskImage:
              'radial-gradient(ellipse 52% 76% at 50% 6%, #000 0%, rgba(0,0,0,0.72) 46%, transparent 88%)',
            mixBlendMode: 'screen',
            filter: 'blur(1.4px)',
          }}
        />

        {/* Anillo de halo exterior */}
        <div
          className="absolute -top-[42px] left-1/2 h-[142px] w-[142px] -translate-x-1/2 rounded-full sm:h-[160px] sm:w-[160px]"
          style={{
            border: '1px solid rgba(255, 206, 128, 0.48)',
            boxShadow:
              '0 0 16px rgba(255, 174, 78, 0.35), inset 0 0 12px rgba(255, 212, 140, 0.25)',
            WebkitMaskImage:
              'linear-gradient(180deg, transparent 22%, #000 50%, #000 100%)',
            maskImage:
              'linear-gradient(180deg, transparent 22%, #000 50%, #000 100%)',
            mixBlendMode: 'screen',
          }}
        />

        {/* Burbuja de lente secundaria */}
        <div
          className="absolute top-[52px] left-1/2 h-[34px] w-[34px] -translate-x-1/2 rounded-full sm:top-[60px]"
          style={{
            background:
              'radial-gradient(circle, rgba(255, 224, 168, 0.18) 0%, rgba(255, 176, 86, 0.28) 82%, transparent 100%)',
            border: '1px solid rgba(255, 214, 148, 0.38)',
            mixBlendMode: 'screen',
          }}
        />

        {/* Núcleo solar brillante pegado al borde superior */}
        <div
          className="absolute -top-[16px] left-1/2 h-[54px] w-[54px] -translate-x-1/2 rounded-full"
          style={{
            background:
              'radial-gradient(circle, #FFFDF5 0%, #FFE6A6 34%, rgba(255, 166, 68, 0.55) 68%, transparent 100%)',
            boxShadow: '0 0 32px 10px rgba(255, 190, 96, 0.78)',
            mixBlendMode: 'screen',
          }}
        />

        {/* Cruz anamórfica cálida */}
        <div
          className="absolute top-[112px] left-1/2 h-[2px] w-[150px] -translate-x-1/2 sm:top-[126px]"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(255, 216, 152, 0.74) 50%, transparent 100%)',
            mixBlendMode: 'screen',
          }}
        />
        <div
          className="absolute top-[80px] left-1/2 h-[66px] w-[2px] -translate-x-1/2 sm:top-[92px]"
          style={{
            background:
              'linear-gradient(180deg, transparent 0%, rgba(255, 216, 152, 0.78) 45%, transparent 100%)',
            mixBlendMode: 'screen',
          }}
        />
      </div>
    </div>
  );
}
