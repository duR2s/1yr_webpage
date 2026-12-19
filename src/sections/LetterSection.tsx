import { useEffect, useRef } from 'react';
import { gsap, ScrollTrigger, useGSAP, prefersReducedMotion } from '@/lib/gsap';
import { LetterLightFlare } from '@/components/LetterLightFlare';
import { visualAssets } from '@/data/assets';
import { siteContent } from '@/data/content';

/**
 * 03 · La Carta: del umbral a la lectura (#72:17 y #81:2)
 * - Altura determinada siempre por la hoja completa del texto + márgenes amplios
 *   superiores e inferiores (nunca queda pegada a los bordes ni cubierta por Galería).
 * - El edificio invertido va de borde a borde de la pantalla (w-full, sin max-w).
 * - La transición inicia en 'top top' con pinSpacing: true; al completarse la apertura
 *   y verse toda la hoja, el scroll normal continúa limpiamente hacia la Galería.
 */
export function LetterSection() {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const leftHalfRef = useRef<HTMLDivElement>(null);
  const rightHalfRef = useRef<HTMLDivElement>(null);
  const paperRef = useRef<HTMLElement>(null);

  // Recalcular el espacio reservado del pin cuando cargan las fuentes o cambia el alto de la sección/carta
  useEffect(() => {
    const paper = paperRef.current;
    const section = sectionRef.current;
    if (!paper) return;

    let rafId = 0;
    const scheduleRefresh = () => {
      window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        ScrollTrigger.refresh();
      });
    };

    const ro = new ResizeObserver(scheduleRefresh);
    ro.observe(paper);
    if (section) ro.observe(section);

    document.fonts?.ready.then(scheduleRefresh).catch(() => {});

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  useGSAP(
    () => {
      if (prefersReducedMotion()) {
        gsap.set('[data-letter="flare"]', { opacity: 0, scale: 1 });
        gsap.set('[data-letter="card-glow"]', { opacity: 1 });
        return;
      }

      const attachPostPinTriggers = (tl: gsap.core.Timeline) => {
        ScrollTrigger.create({
          trigger: sectionRef.current,
          start: () => (tl.scrollTrigger ? tl.scrollTrigger.end + 12 : 'bottom bottom'),
          invalidateOnRefresh: true,
          onEnter: () => {
            gsap.to('[data-letter="flare-exit"]', {
              opacity: 0,
              y: -24,
              scale: 0.92,
              duration: 0.5,
              ease: 'power2.out',
              overwrite: 'auto',
            });
            gsap.to('[data-letter="card-glow"]', {
              opacity: 1,
              duration: 0.65,
              delay: 0.12,
              ease: 'power2.out',
              overwrite: 'auto',
            });
          },
          onLeaveBack: () => {
            gsap.to('[data-letter="flare-exit"]', {
              opacity: 1,
              y: 0,
              scale: 1,
              duration: 0.45,
              ease: 'power2.out',
              overwrite: 'auto',
            });
            gsap.to('[data-letter="card-glow"]', {
              opacity: 0,
              duration: 0.35,
              ease: 'power2.in',
              overwrite: 'auto',
            });
          },
        });
      };

      const mm = gsap.matchMedia();

      const getWingFinalY = () => {
        const paper = paperRef.current;
        const wing = leftHalfRef.current;
        if (!paper || !wing) return 260;
        const paperTop = paper.offsetTop;
        const paperHeight = paper.offsetHeight;
        const wingHeight = wing.offsetHeight;
        // Centra verticalmente las dos mitades del edificio junto a la carta
        // (borde superior del edificio ~20% debajo del borde superior de la hoja)
        return Math.max(
          paperTop + paperHeight * 0.2,
          paperTop + (paperHeight - wingHeight) * 0.5,
        );
      };

      mm.add('(min-width: 768px)', () => {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top top',
            end: '+=85%',
            pin: true,
            pinSpacing: true,
            scrub: 0.75,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            snap: {
              snapTo: [0, 1],
              duration: { min: 0.25, max: 0.65 },
              delay: 0.18,
              ease: 'power2.inOut',
            },
          },
        });

        tl.fromTo(
          leftHalfRef.current,
          { x: 0, xPercent: 0, y: 0 },
          { x: -221, xPercent: 0, y: getWingFinalY, ease: 'power2.inOut', duration: 1 },
          0,
        )
          .fromTo(
            rightHalfRef.current,
            { x: 0, xPercent: 0, y: 0 },
            { x: 221, xPercent: 0, y: getWingFinalY, ease: 'power2.inOut', duration: 1 },
            0,
          )
          .fromTo(
            paperRef.current,
            { y: 380 },
            { y: 0, ease: 'power2.out', duration: 1 },
            0,
          )
          .fromTo(
            '[data-letter="flare"]',
            { opacity: 0, scale: 0.85 },
            { opacity: 1, scale: 1, ease: 'power2.out', duration: 0.5 },
            0.5,
          );

        attachPostPinTriggers(tl);
      });

      mm.add('(max-width: 767px)', () => {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top top',
            end: '+=75%',
            pin: true,
            pinSpacing: true,
            scrub: 0.75,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            snap: {
              snapTo: [0, 1],
              duration: { min: 0.25, max: 0.6 },
              delay: 0.18,
              ease: 'power2.inOut',
            },
          },
        });

        tl.fromTo(
          leftHalfRef.current,
          { x: 0, xPercent: 0, y: 0 },
          { x: 0, xPercent: -52, y: 0, ease: 'power2.inOut', duration: 1 },
          0,
        )
          .fromTo(
            rightHalfRef.current,
            { x: 0, xPercent: 0, y: 0 },
            { x: 0, xPercent: 52, y: 0, ease: 'power2.inOut', duration: 1 },
            0,
          )
          .fromTo(
            paperRef.current,
            { y: 420 },
            { y: 0, ease: 'power2.out', duration: 0.9 },
            0.1,
          )
          .fromTo(
            '[data-letter="flare"]',
            { opacity: 0, scale: 0.85 },
            { opacity: 1, scale: 1, ease: 'power2.out', duration: 0.5 },
            0.5,
          );

        attachPostPinTriggers(tl);
      });

      // El brillo de los bordes de la carta desaparece suavemente al empezar a abandonar la sección
      gsap.fromTo(
        '[data-letter="card-glow-exit"]',
        { opacity: 1 },
        {
          opacity: 0,
          ease: 'power1.out',
          immediateRender: false,
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'bottom 85%',
            end: 'bottom 45%',
            scrub: true,
            invalidateOnRefresh: true,
          },
        },
      );
    },
    { scope: wrapperRef },
  );

  return (
    <div ref={wrapperRef} className="relative w-full">
      {/* Destello fijo al viewport (fuera de la <section> pineada para que transform no rompa position: fixed) */}
      <LetterLightFlare />

      <section
        ref={sectionRef}
        aria-label="La carta"
        className="bg-letter-sky relative flex min-h-[100svh] w-full flex-col items-center justify-between overflow-clip pt-32 pb-0 sm:pt-44"
      >
      {/* Edificio invertido de borde a borde de la pantalla (w-full, sin max-w que lo corte) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full overflow-hidden"
      >
        {visualAssets.secessionBuilding ? (
          <div className="relative h-full w-full">
            {/* Mitad izquierda: su borde exterior se extiende más allá del borde izquierdo al abrirse */}
            <div
              ref={leftHalfRef}
              className="letter-wing-left absolute inset-x-0 top-0 h-[250px] w-full will-change-transform sm:h-[420px] lg:h-[520px]"
              style={{ clipPath: 'inset(0 50% 0 0)' }}
            >
              <img
                src={visualAssets.secessionBuilding}
                alt=""
                className="relative left-1/2 h-full w-[150%] max-w-none -translate-x-1/2 rotate-180 object-cover object-bottom md:left-0 md:w-full md:translate-x-0"
                loading="lazy"
              />
            </div>

            {/* Mitad derecha: su borde exterior se extiende más allá del borde derecho al abrirse */}
            <div
              ref={rightHalfRef}
              className="letter-wing-right absolute inset-x-0 top-0 h-[250px] w-full will-change-transform sm:h-[420px] lg:h-[520px]"
              style={{ clipPath: 'inset(0 0 0 50%)' }}
            >
              <img
                src={visualAssets.secessionBuilding}
                alt=""
                className="relative left-1/2 h-full w-[150%] max-w-none -translate-x-1/2 rotate-180 object-cover object-bottom md:left-0 md:w-full md:translate-x-0"
                loading="lazy"
              />
            </div>
          </div>
        ) : (
          <div className="h-[320px] w-full bg-gradient-to-b from-[#8b6b4a]/40 to-transparent" />
        )}
      </div>

      {/* Papel de carta: tipografía 1.25rem y espaciados proporcionales */}
      <article
        ref={paperRef}
        className="paper-sheet relative z-20 mx-6 flex w-[calc(100%-3rem)] max-w-[380px] flex-col gap-[1.55rem] p-[2.2rem] will-change-transform sm:p-[2.5rem]"
      >
        {/* Brillo y destello en los bordes: aparece cuando termina la traslación y se desvanece al salir */}
        <div
          data-letter="card-glow-exit"
          aria-hidden="true"
          className="pointer-events-none absolute -inset-[1px] z-30"
        >
          <div
            data-letter="card-glow"
            className="letter-card-glow-halo relative h-full w-full opacity-0"
          >
            <div className="letter-card-glow-ring absolute -inset-[1px]" />
          </div>
        </div>
        <h2 className="text-center font-literary text-[1.7rem] leading-[1.5] font-normal tracking-[0.06em] text-[#33291F]">
          {siteContent.letter.title}
        </h2>

        <div className="flex flex-col gap-[1.8rem] font-literary text-[1.25rem] leading-[1.5] text-[#33291F] sm:gap-[2.2rem]">
          {siteContent.letter.paragraphs.map((paragraph, index) => (
            <p key={index} className="whitespace-pre-line">
              {paragraph}
            </p>
          ))}
        </div>
      </article>

      {/* Mural inferior pegado al borde inferior: 12/12 desktop, 10/12 iPad vertical, 8/12 mobile */}
      {visualAssets.dionysusAltarMural && (
        <div
          aria-hidden="true"
          className="pointer-events-none relative z-10 mt-16 w-full overflow-hidden select-none sm:mt-24 lg:mt-28"
        >
          <img
            src={visualAssets.dionysusAltarMural}
            alt=""
            className="relative left-1/2 block h-auto w-[150%] max-w-none -translate-x-1/2 md:w-[120%] lg:w-full"
          />
        </div>
      )}
      </section>
    </div>
  );
}
