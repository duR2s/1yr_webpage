import { useEffect, useRef, useState } from 'react';
import { gsap, useGSAP, prefersReducedMotion } from '@/lib/gsap';
import { visualAssets } from '@/data/assets';
import { siteContent } from '@/data/content';

interface ElapsedNumbers {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function computeElapsedNumbers(startIso: string): ElapsedNumbers {
  const startMs = new Date(startIso).getTime();
  const nowMs = Date.now();
  const diffSec = Math.max(0, Math.floor((nowMs - startMs) / 1000));

  return {
    days: Math.floor(diffSec / 86400),
    hours: Math.floor((diffSec % 86400) / 3600),
    minutes: Math.floor((diffSec % 3600) / 60),
    seconds: diffSec % 60,
  };
}

/**
 * Ranura de un solo dígito con ancho reservado mediante fantasma invisible ('0').
 * Durante la subida rápida inicial (skipSlide = true) muestra los números directo
 * para que el conteo desde 0 sea fluido y sin saltos.
 */
function AnimatedDigit({
  digit,
  skipSlide,
}: {
  digit: string;
  skipSlide: boolean;
}) {
  const [prevDigit, setPrevDigit] = useState<string | null>(null);
  const [currentDigit, setCurrentDigit] = useState(digit);
  const [tickKey, setTickKey] = useState(0);

  useEffect(() => {
    if (digit === currentDigit) return;
    if (skipSlide) {
      setPrevDigit(null);
      setCurrentDigit(digit);
      return;
    }
    setPrevDigit(currentDigit);
    setCurrentDigit(digit);
    setTickKey((k) => k + 1);
  }, [digit, currentDigit, skipSlide]);

  return (
    <span className="relative inline-flex justify-center overflow-hidden">
      <span
        aria-hidden="true"
        className="invisible pointer-events-none select-none"
      >
        0
      </span>

      {!skipSlide && prevDigit !== null && (
        <span
          key={`out-${tickKey}`}
          aria-hidden="true"
          className="counter-digit-exit pointer-events-none absolute inset-0 flex items-center justify-center"
        >
          {prevDigit}
        </span>
      )}

      <span
        key={skipSlide ? 'fast' : `in-${tickKey}`}
        className={`absolute inset-0 flex items-center justify-center ${
          !skipSlide && tickKey > 0 ? 'counter-digit-enter' : ''
        }`}
      >
        {currentDigit}
      </span>
    </span>
  );
}

export function CounterSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const numbersRef = useRef<HTMLDivElement>(null);

  const [hasEntered, setHasEntered] = useState(false);
  const [isCountingUp, setIsCountingUp] = useState(false);
  const [displayNums, setDisplayNums] = useState<ElapsedNumbers>({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });

  // 1. Detectar exactamente cuando los números ya son visibles en pantalla
  useEffect(() => {
    const target = numbersRef.current;
    if (!target || hasEntered) return;

    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setHasEntered(true);
          io.disconnect();
        }
      },
      { threshold: 0.35 },
    );

    io.observe(target);
    return () => io.disconnect();
  }, [hasEntered]);

  // 2. Animación de subida rápida desde 0s hasta la cantidad real + reloj en vivo
  useEffect(() => {
    if (!hasEntered) return;

    if (prefersReducedMotion()) {
      setDisplayNums(computeElapsedNumbers(siteContent.counter.startDateIso));
      const id = window.setInterval(() => {
        setDisplayNums(computeElapsedNumbers(siteContent.counter.startDateIso));
      }, 1000);
      return () => window.clearInterval(id);
    }

    setIsCountingUp(true);
    const target = computeElapsedNumbers(siteContent.counter.startDateIso);
    const progressObj = { p: 0 };

    const tween = gsap.to(progressObj, {
      p: 1,
      duration: 1.55,
      ease: 'power3.out',
      onUpdate: () => {
        const p = progressObj.p;
        setDisplayNums({
          days: Math.round(target.days * p),
          hours: Math.round(target.hours * p),
          minutes: Math.round(target.minutes * p),
          seconds: Math.round(target.seconds * p),
        });
      },
      onComplete: () => {
        setDisplayNums(computeElapsedNumbers(siteContent.counter.startDateIso));
        setIsCountingUp(false);
      },
    });

    const intervalId = window.setInterval(() => {
      if (tween.isActive()) return;
      setDisplayNums(computeElapsedNumbers(siteContent.counter.startDateIso));
    }, 1000);

    return () => {
      tween.kill();
      window.clearInterval(intervalId);
    };
  }, [hasEntered]);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;

      gsap.from('[data-counter="card"]', {
        y: 28,
        opacity: 0,
        duration: 0.9,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 76%',
        },
      });
    },
    { scope: sectionRef },
  );

  const units = [
    {
      value: String(displayNums.days),
      label: siteContent.counter.labels.days,
      minDigits: 3,
    },
    {
      value: String(displayNums.hours).padStart(2, '0'),
      label: siteContent.counter.labels.hours,
      minDigits: 2,
    },
    {
      value: String(displayNums.minutes).padStart(2, '0'),
      label: siteContent.counter.labels.minutes,
      minDigits: 2,
    },
    {
      value: String(displayNums.seconds).padStart(2, '0'),
      label: siteContent.counter.labels.seconds,
      minDigits: 2,
    },
  ];

  return (
    <section
      ref={sectionRef}
      aria-label="Contador juntos desde"
      className="relative isolate -mt-px flex w-full flex-col items-center justify-center overflow-hidden bg-white pt-6 pb-[94px] sm:pt-8 sm:pb-[125px]"
      style={{
        background:
          'radial-gradient(50% 50% at 50% 50%, rgba(255, 255, 255, 0.9) 0%, #FFFFFF 100%)',
      }}
    >
      {/* Composición centrada (z-30 para mantenerse nítida sobre el velo blanco superior) */}
      <div
        data-counter="card"
        data-snap="center"
        className="relative z-30 mx-auto flex w-full max-w-[1440px] flex-col items-center px-2 sm:px-10 xl:px-[96px]"
      >
        {/* Título curvo suave siguiendo la máscara circular en mobile (radio ~1.4× mayor para no deformar letras) */}
        <svg
          viewBox="0 0 400 105"
          className="pointer-events-none -mb-[34px] h-auto w-full max-w-[390px] overflow-visible select-none sm:hidden"
          role="img"
          aria-label={siteContent.counter.heading}
        >
          <defs>
            <path
              id="counter-arc-mobile"
              d="M 24 128 A 270 270 0 0 1 376 128"
              fill="none"
            />
          </defs>
          <text
            className="fill-[#1A1714] font-titling text-[24px] tracking-[0.1em]"
            textAnchor="middle"
          >
            <textPath href="#counter-arc-mobile" startOffset="50%">
              {siteContent.counter.heading}
            </textPath>
          </text>
        </svg>

        {/* Título curvo suave siguiendo la máscara ovalada en tablet/desktop */}
        <svg
          viewBox="0 0 1200 115"
          className="pointer-events-none -mb-4 hidden h-auto w-full overflow-visible select-none sm:block lg:-mb-5"
          role="img"
          aria-label={siteContent.counter.heading}
        >
          <defs>
            <path
              id="counter-arc-desktop"
              d="M 80 120 A 900 190 0 0 1 1120 120"
              fill="none"
            />
          </defs>
          <text
            className="fill-[#1A1714] font-titling text-[34px] tracking-[0.1em]"
            textAnchor="middle"
          >
            <textPath href="#counter-arc-desktop" startOffset="50%">
              {siteContent.counter.heading}
            </textPath>
          </text>
        </svg>

        {/* Máscara difuminada: círculo amplio casi a los bordes en mobile, óvalo en tablet/desktop */}
        <div className="relative flex aspect-square w-full max-w-[390px] items-center justify-center overflow-hidden p-6 sm:aspect-auto sm:max-w-none sm:px-10 sm:py-12 lg:px-14 lg:py-14">
          {/* Solo Avenue to Schloss dentro de la máscara difuminada (sin fondo azul de nubes) */}
          <div
            aria-hidden="true"
            className="counter-grove-mask pointer-events-none absolute inset-0 overflow-hidden"
          >
            {visualAssets.groveAvenue && (
              <img
                src={visualAssets.groveAvenue}
                alt=""
                className="absolute inset-0 h-full w-full object-cover object-center"
                loading="lazy"
              />
            )}
          </div>

          {/* Sin cápsulas ni cards: solo números y unidades con drop-shadow notorio */}
          <div
            ref={numbersRef}
            className="relative z-10 grid grid-cols-2 gap-6 sm:flex sm:flex-wrap sm:items-end sm:justify-center sm:gap-10 lg:gap-14"
          >
            {units.map((unit) => {
              const slotCount = Math.max(unit.minDigits, unit.value.length);
              const digits = unit.value.padStart(slotCount, '0').split('');

              return (
                <div
                  key={unit.label}
                  className="inline-flex flex-col items-center gap-1"
                >
                  <span
                    aria-label={`${unit.value} ${unit.label.toLowerCase()}`}
                    className="inline-flex font-numeral text-[clamp(52px,9.2vw,136px)] leading-[1.02] font-normal text-[#FFF9E8] tabular-nums"
                    style={{
                      textShadow:
                        '0 6px 24px rgba(0, 0, 0, 0.78), 0 2px 6px rgba(0, 0, 0, 0.65)',
                    }}
                  >
                    {digits.map((d, idx) => (
                      <AnimatedDigit
                        key={idx}
                        digit={d}
                        skipSlide={isCountingUp}
                      />
                    ))}
                  </span>
                  <span
                    className="font-literary text-[20px] leading-[1.15] tracking-[0.08em] text-[#FFF9E8] sm:text-[28px]"
                    style={{
                      textShadow:
                        '0 4px 14px rgba(0, 0, 0, 0.82), 0 1px 4px rgba(0, 0, 0, 0.7)',
                    }}
                  >
                    {unit.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
