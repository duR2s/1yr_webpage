import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { gsap, useGSAP, prefersReducedMotion } from '@/lib/gsap';
import { HeroFluidGas } from '@/scenes/HeroFluidGas';
import { visualAssets } from '@/data/assets';
import { siteContent } from '@/data/content';

const SHOW_SUN_CONTROLS = false;

type SunEasingType =
  | 'linear'
  | 'easeIn'
  | 'easeOut'
  | 'easeInOut'
  | 'sineInOut'
  | 'expoOut';

const SUN_EASING_OPTIONS: Array<{ value: SunEasingType; label: string }> = [
  { value: 'linear', label: 'Linear (constante)' },
  { value: 'easeIn', label: 'Ease In (acelera)' },
  { value: 'easeOut', label: 'Ease Out (frena suave)' },
  { value: 'easeInOut', label: 'Ease In-Out (suave)' },
  { value: 'sineInOut', label: 'Sine In-Out (natural)' },
  { value: 'expoOut', label: 'Expo Out (destello rápido)' },
];

function applySunEasing(t: number, easing: SunEasingType): number {
  switch (easing) {
    case 'easeIn':
      return t * t * t;
    case 'easeOut':
      return 1 - Math.pow(1 - t, 3);
    case 'easeInOut':
      return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    case 'sineInOut':
      return -(Math.cos(Math.PI * t) - 1) / 2;
    case 'expoOut':
      return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
    case 'linear':
    default:
      return t;
  }
}

interface SunRimSettings {
  durationSec: number;
  pauseSec: number;
  easing: SunEasingType;
  edgeThickness: number;
  blur: number;
  opacity: number;
  glowRadius: number;
  beamWidth: number;
  angleDeg: number;
  titleColor: string;
  kissColor: string;
}

const DEFAULT_SUN_SETTINGS: SunRimSettings = {
  durationSec: 5.5,
  pauseSec: 0,
  easing: 'easeOut',
  edgeThickness: 4.6,
  blur: 1,
  opacity: 1,
  glowRadius: 12,
  beamWidth: 41,
  angleDeg: 112,
  titleColor: '#FFFFFF',
  kissColor: '#fcdd03',
};

function SunSliderRow({
  label,
  value,
  defaultValue,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  defaultValue: number;
  min: number;
  max: number;
  step: number;
  onChange: (next: number) => void;
}) {
  const defaultPercent = Math.max(
    0,
    Math.min(100, ((defaultValue - min) / (max - min)) * 100),
  );
  const format = (n: number) =>
    Number.isInteger(step)
      ? String(n)
      : n.toFixed(String(step).split('.')[1]?.length ?? 2);
  const isModified = Math.abs(value - defaultValue) > step * 0.25;

  return (
    <label className="flex flex-col gap-1 text-[11px]">
      <span className="flex items-center justify-between gap-2 text-[#F4EDDB]/90">
        <span>{label}</span>
        <span className="flex items-center gap-1.5 font-mono text-[10px]">
          <span className={isModified ? 'text-[#E6D4A6]' : 'text-[#F4EDDB]/75'}>
            {format(value)}
          </span>
          {isModified && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                onChange(defaultValue);
              }}
              className="cursor-pointer text-[9px] text-[#F4EDDB]/50 underline hover:text-[#E6D4A6]"
            >
              ({format(defaultValue)})
            </button>
          )}
        </span>
      </span>
      <div className="relative flex h-4 items-center">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 z-0 h-3.5 w-[2px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#E6D4A6]/85"
          style={{ left: `calc(7px + (100% - 14px) * ${defaultPercent / 100})` }}
        />
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          className="relative z-10 h-1.5 w-full cursor-pointer accent-[#E6D4A6]"
        />
      </div>
    </label>
  );
}

/**
 * 01 · Portada:
 * - Cielo base de borde a borde + simulación Navier-Stokes con colisión en El Beso y "Tuyo".
 * - Mobile: subtítulo, título y pintura centrados en pantalla ocupando todo el ancho disponible.
 * - Desktop: 8 columnas interiores (cols 3 a 10).
 * - Destello solar únicamente en las caras superiores de los bordes ("Tuyo" en blanco, El Beso en dorado brillante).
 */
export function HeroSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const hoverWrapRef = useRef<HTMLDivElement>(null);
  const floatWrapRef = useRef<HTMLDivElement>(null);
  const [sun, setSun] = useState<SunRimSettings>(DEFAULT_SUN_SETTINGS);
  const sunRef = useRef<SunRimSettings>(DEFAULT_SUN_SETTINGS);
  const [isLockupHovered, setIsLockupHovered] = useState(false);
  const [isPermanentHover, setIsPermanentHover] = useState(false);
  const isEffectActive = isPermanentHover || isLockupHovered;
  const isHoveredRef = useRef(false);
  const [showHitboxes, setShowHitboxes] = useState(false);
  const [sunPanelOpen, setSunPanelOpen] = useState(true);
  const [sunCopied, setSunCopied] = useState(false);

  useEffect(() => {
    sunRef.current = sun;
  }, [sun]);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1023px), (hover: none), (pointer: coarse)');
    const sync = () => setIsPermanentHover(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    isHoveredRef.current = isEffectActive;
    const hoverEl = hoverWrapRef.current;
    const floatEl = floatWrapRef.current;
    if (!hoverEl || !floatEl || prefersReducedMotion()) return;

    gsap.killTweensOf(hoverEl);
    gsap.killTweensOf(floatEl);

    if (isEffectActive) {
      // Crecimiento suave y flotación inmediata en paralelo (sin esperar a onComplete)
      gsap.to(hoverEl, {
        scale: 1.05,
        y: -10,
        duration: 0.72,
        ease: 'power3.out',
      });
      gsap.to(floatEl, {
        y: -10,
        duration: 2.1,
        ease: 'sine.inOut',
        yoyo: true,
        repeat: -1,
      });
    } else {
      // Mismo retorno suave al perder el hover
      gsap.to(hoverEl, {
        scale: 1,
        y: 0,
        duration: 0.72,
        ease: 'power3.out',
      });
      gsap.to(floatEl, {
        y: 0,
        duration: 0.72,
        ease: 'power3.out',
      });
    }
  }, [isEffectActive]);

  // Loop rAF ligero que actualiza --sun-pos en tiempo real (se pausa durante hover)
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const stage = stageRef.current;
    if (!stage) return;

    let rafId = 0;
    let cycleElapsed = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      if (!isHoveredRef.current) {
        const { durationSec, pauseSec, easing } = sunRef.current;
        const dur = Math.max(0.2, durationSec);
        const total = dur + Math.max(0, pauseSec);

        cycleElapsed = (cycleElapsed + dt) % total;

        const rawProgress = Math.min(1, cycleElapsed / dur);
        const easedProgress = applySunEasing(rawProgress, easing);
        const posPct = cycleElapsed <= dur ? 110 - easedProgress * 120 : -10;

        stage.style.setProperty('--sun-pos', `${posPct.toFixed(2)}%`);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const halfBeam = sun.beamWidth / 2;
  const innerStart = Math.max(2, 50 - halfBeam);
  const midStart = Math.max(5, 50 - halfBeam * 0.45);
  const midEnd = Math.min(95, 50 + halfBeam * 0.45);
  const innerEnd = Math.min(98, 50 + halfBeam);

  const sunMaskGradient = `linear-gradient(${sun.angleDeg}deg, transparent 0%, transparent ${innerStart}%, rgba(0, 0, 0, 0.65) ${midStart}%, #000000 50%, rgba(0, 0, 0, 0.65) ${midEnd}%, transparent ${innerEnd}%, transparent 100%)`;

  const sunSweepStyle = {
    '--sun-mask': sunMaskGradient,
  } as CSSProperties;

  const updateSun = <K extends keyof SunRimSettings>(
    key: K,
    val: SunRimSettings[K],
  ) => {
    setSun((prev) => ({ ...prev, [key]: val }));
  };

  const handleCopySun = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(sun, null, 2));
      setSunCopied(true);
      window.setTimeout(() => setSunCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;

      gsap.from('[data-hero="kiss"]', {
        y: 120,
        opacity: 0,
        duration: 2.1,
        ease: 'power3.out',
      });

      gsap.from('[data-hero="title"]', {
        y: 220,
        opacity: 0,
        duration: 2.6,
        delay: 0.25,
        ease: 'power3.out',
      });
    },
    { scope: sectionRef },
  );

  return (
    <section
      ref={sectionRef}
      data-snap="start"
      aria-label="Portada"
      className="relative flex min-h-[100svh] w-full flex-col justify-center select-none pt-10 pb-24 lg:block lg:min-h-0 lg:pt-16 lg:pb-32 xl:pt-[78px] xl:pb-[150px]"
    >
      {/* Filtros SVG: extraen únicamente los bordes superiores ("Tuyo" y El Beso dorado brillante) */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute h-0 w-0 overflow-hidden"
      >
        <defs>
          <filter
            id="hero-sun-top-rim-title"
            x="-5%"
            y="-5%"
            width="110%"
            height="110%"
            colorInterpolationFilters="sRGB"
          >
            <feOffset
              in="SourceAlpha"
              dx="0"
              dy={sun.edgeThickness}
              result="shifted"
            />
            <feComposite
              in="SourceAlpha"
              in2="shifted"
              operator="out"
              result="topEdge"
            />
            <feGaussianBlur
              in="topEdge"
              stdDeviation={sun.blur}
              result="softEdge"
            />
            <feFlood
              floodColor={sun.titleColor}
              floodOpacity={sun.opacity}
              result="sunColor"
            />
            <feComposite
              in="sunColor"
              in2="softEdge"
              operator="in"
              result="litRim"
            />
            <feMerge>
              <feMergeNode in="litRim" />
              <feMergeNode in="litRim" />
            </feMerge>
          </filter>

          <filter
            id="hero-sun-top-rim-kiss"
            x="-5%"
            y="-5%"
            width="110%"
            height="110%"
            colorInterpolationFilters="sRGB"
          >
            <feOffset
              in="SourceAlpha"
              dx="0"
              dy={sun.edgeThickness}
              result="shifted"
            />
            <feComposite
              in="SourceAlpha"
              in2="shifted"
              operator="out"
              result="topEdge"
            />
            <feGaussianBlur
              in="topEdge"
              stdDeviation={sun.blur}
              result="softEdge"
            />
            <feFlood
              floodColor={sun.kissColor}
              floodOpacity={sun.opacity}
              result="goldColor"
            />
            <feComposite
              in="goldColor"
              in2="softEdge"
              operator="in"
              result="litRim"
            />
            <feMerge>
              <feMergeNode in="litRim" />
              <feMergeNode in="litRim" />
              <feMergeNode in="litRim" />
            </feMerge>
          </filter>
        </defs>
      </svg>

      {/* Fondo de cielo de borde a borde */}
      <div className="absolute inset-0 overflow-hidden bg-[#4196D3]">
        {visualAssets.skyClouds && (
          <img
            src={visualAssets.skyClouds}
            alt=""
            className="h-full w-full object-cover object-center"
            fetchPriority="high"
          />
        )}
      </div>

      {/* Simulación de gas Navier-Stokes con colisión en "Tuyo" y El Beso */}
      <HeroFluidGas
        skyImageUrl={visualAssets.skyClouds}
        monolithImageUrl={visualAssets.klimtKiss}
      />

      {/* Panel flotante de calibración del brillo solar */}
      {SHOW_SUN_CONTROLS && (
        <aside
          aria-label="Controles de brillo solar"
          onPointerDown={(e) => e.stopPropagation()}
          onPointerMove={(e) => e.stopPropagation()}
          className="pointer-events-auto absolute top-4 right-4 z-40 w-[264px] select-text rounded-xl border border-white/25 bg-[#16241E]/85 p-3.5 text-[#F4EDDB] shadow-[0_12px_32px_rgba(0,0,0,0.32)] backdrop-blur-md"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-medium tracking-[0.12em] uppercase">
              Brillo Solar · Bordes
            </span>
            <button
              type="button"
              onClick={() => setSunPanelOpen((o) => !o)}
              className="cursor-pointer rounded border border-white/25 px-2 py-0.5 font-mono text-[10px] hover:bg-white/10"
            >
              {sunPanelOpen ? 'Minimizar' : 'Abrir'}
            </button>
          </div>

          {sunPanelOpen && (
            <div className="mt-3 flex flex-col gap-2">
              <SunSliderRow
                label="Duración barrido (s)"
                value={sun.durationSec}
                defaultValue={DEFAULT_SUN_SETTINGS.durationSec}
                min={1}
                max={25}
                step={0.5}
                onChange={(v) => updateSun('durationSec', v)}
              />
              <SunSliderRow
                label="Pausa entre ciclos (s)"
                value={sun.pauseSec}
                defaultValue={DEFAULT_SUN_SETTINGS.pauseSec}
                min={0}
                max={25}
                step={0.5}
                onChange={(v) => updateSun('pauseSec', v)}
              />
              <label className="flex flex-col gap-1 text-[11px]">
                <span className="text-[#F4EDDB]/90">Curva de velocidad</span>
                <select
                  value={sun.easing}
                  onChange={(e) =>
                    updateSun('easing', e.target.value as SunEasingType)
                  }
                  className="cursor-pointer rounded border border-white/25 bg-[#1E3028] px-2 py-1 text-[11px] text-[#F4EDDB] outline-none focus:border-[#E6D4A6]"
                >
                  {SUN_EASING_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
              <SunSliderRow
                label="Grosor borde (px)"
                value={sun.edgeThickness}
                defaultValue={DEFAULT_SUN_SETTINGS.edgeThickness}
                min={1}
                max={10}
                step={0.2}
                onChange={(v) => updateSun('edgeThickness', v)}
              />
              <SunSliderRow
                label="Desenfoque (blur)"
                value={sun.blur}
                defaultValue={DEFAULT_SUN_SETTINGS.blur}
                min={0}
                max={3}
                step={0.05}
                onChange={(v) => updateSun('blur', v)}
              />
              <SunSliderRow
                label="Opacidad brillo"
                value={sun.opacity}
                defaultValue={DEFAULT_SUN_SETTINGS.opacity}
                min={0.1}
                max={1}
                step={0.05}
                onChange={(v) => updateSun('opacity', v)}
              />
              <SunSliderRow
                label="Intensidad glow (px)"
                value={sun.glowRadius}
                defaultValue={DEFAULT_SUN_SETTINGS.glowRadius}
                min={0}
                max={20}
                step={1}
                onChange={(v) => updateSun('glowRadius', v)}
              />
              <SunSliderRow
                label="Ancho del haz (%)"
                value={sun.beamWidth}
                defaultValue={DEFAULT_SUN_SETTINGS.beamWidth}
                min={10}
                max={80}
                step={1}
                onChange={(v) => updateSun('beamWidth', v)}
              />
              <SunSliderRow
                label="Ángulo del haz (°)"
                value={sun.angleDeg}
                defaultValue={DEFAULT_SUN_SETTINGS.angleDeg}
                min={0}
                max={180}
                step={1}
                onChange={(v) => updateSun('angleDeg', v)}
              />

              <div className="mt-1 flex items-center justify-between gap-2 text-[11px]">
                <label className="flex items-center gap-1.5">
                  <span>Tuyo</span>
                  <input
                    type="color"
                    value={sun.titleColor}
                    onChange={(e) => updateSun('titleColor', e.target.value)}
                    className="h-5 w-7 cursor-pointer rounded border border-white/25 bg-transparent"
                  />
                </label>
                <label className="flex items-center gap-1.5">
                  <span>El Beso</span>
                  <input
                    type="color"
                    value={sun.kissColor}
                    onChange={(e) => updateSun('kissColor', e.target.value)}
                    className="h-5 w-7 cursor-pointer rounded border border-white/25 bg-transparent"
                  />
                </label>
              </div>

              <label className="flex cursor-pointer items-center gap-1.5 border-t border-white/15 pt-1.5 text-[11px]">
                <input
                  type="checkbox"
                  checked={showHitboxes}
                  onChange={(e) => setShowHitboxes(e.target.checked)}
                  className="accent-[#E6D4A6]"
                />
                <span>Ver hitboxes hover</span>
              </label>

              <div className="mt-1 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSun(DEFAULT_SUN_SETTINGS)}
                  className="flex-1 cursor-pointer rounded border border-white/20 py-1 font-mono text-[10px] hover:bg-white/10"
                >
                  Reset
                </button>
                <button
                  type="button"
                  onClick={handleCopySun}
                  className="flex-1 cursor-pointer rounded bg-[#E6D4A6] py-1 font-mono text-[10px] font-medium text-[#1A1714] hover:bg-[#F9F0D9]"
                >
                  {sunCopied ? '¡Copiado!' : 'Copiar JSON'}
                </button>
              </div>
            </div>
          )}
        </aside>
      )}

      {/* Retícula de 12 columnas */}
      <div className="pointer-events-none relative z-10 mx-auto w-full max-w-[1440px] px-3 sm:px-8 xl:px-[96px]">
        <div className="grid grid-cols-12 items-center gap-x-2 sm:gap-x-6">
          <p
            className="col-span-12 mb-14 text-center font-titling text-[15px] leading-[1.35] tracking-[0.04em] text-[#FEFCE8] drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)] sm:mb-16 sm:text-[18px] lg:mb-2 lg:text-left lg:text-[20px] xl:mb-0 xl:pl-[10px] xl:text-[24px] xl:leading-[33px]"
            style={{
              textShadow:
                '0 2px 10px rgba(0, 20, 40, 0.85), 0 1px 3px rgba(0, 20, 40, 0.9)',
            }}
          >
            {siteContent.hero.kicker}
          </p>

          <div
            ref={stageRef}
            className="hero-ten-col-stage col-span-12 lg:col-start-3 lg:col-span-8"
          >
            <div
              ref={hoverWrapRef}
              className="relative h-[56svh] min-h-[390px] max-h-[540px] w-full will-change-transform md:h-[65.625cqw] md:min-h-0 md:max-h-none"
            >
              <div
                ref={floatWrapRef}
                className="relative grid h-full w-full grid-cols-12 grid-rows-[1fr_auto] will-change-transform md:block"
              >
                {/* 1. Hitbox de El Beso (misma altura y ancho exactos que el monolito, centrado horizontalmente) */}
                <div
                  aria-hidden="true"
                  onPointerEnter={() => setIsLockupHovered(true)}
                  onPointerLeave={() => setIsLockupHovered(false)}
                  className={`pointer-events-auto absolute top-0 left-1/2 z-40 h-full aspect-[238/672] -translate-x-1/2 transition-colors md:aspect-auto md:w-[23.2422cqw] ${
                    showHitboxes
                      ? 'border border-dashed border-amber-200/80 bg-amber-400/20'
                      : ''
                  }`}
                />

                {/* 2. Hitboxes vectoriales exactas de "Tuyo" (desde Group 2.svg, escalan sin deformarse) */}
                <div className="pointer-events-none relative col-span-12 row-start-2 self-end z-40 flex h-[56.152cqw] w-full items-center justify-center md:static md:block md:h-auto">
                  <svg
                    viewBox="0 0 1162 686"
                    fill="none"
                    aria-hidden="true"
                    className="pointer-events-none absolute left-1/2 -translate-x-1/2 overflow-visible md:top-[2.993cqw]"
                    style={{
                      width: '113.4766cqw',
                      height: '66.9922cqw',
                    }}
                  >
                  <g
                    className="pointer-events-auto cursor-default"
                    onPointerEnter={() => setIsLockupHovered(true)}
                    onPointerLeave={() => setIsLockupHovered(false)}
                    fill={
                      showHitboxes ? 'rgba(154, 29, 29, 0.48)' : 'transparent'
                    }
                    stroke={
                      showHitboxes ? 'rgba(255, 196, 196, 0.85)' : 'none'
                    }
                    strokeWidth={2}
                  >
                    <rect x="282" y="249.07" width="812" height="190" />
                    <rect
                      x="213.386"
                      y="132.484"
                      width="290.858"
                      height="174.292"
                      rx="87.1459"
                      transform="rotate(-25 213.386 132.484)"
                    />
                    <rect
                      x="339"
                      y="45.0703"
                      width="271"
                      height="229"
                      rx="101.5"
                    />
                    <rect
                      x="203"
                      y="384.952"
                      width="193.749"
                      height="84.2865"
                      rx="42.1432"
                      transform="rotate(-25 203 384.952)"
                    />
                    <rect
                      x="619.489"
                      y="541.773"
                      width="246.031"
                      height="56.9853"
                      rx="28.4926"
                      transform="rotate(-40 619.489 541.773)"
                    />
                  </g>
                  </svg>
                </div>

              {/* Plano 1 (z-10): El Beso recortado en monolito central */}
              <div
                data-hero="kiss"
                data-fluid-obstacle="monolith"
                className="absolute top-0 left-1/2 z-10 h-full aspect-[238/672] -translate-x-1/2 overflow-hidden will-change-transform md:aspect-auto md:w-[23.2422cqw]"
              >
                {visualAssets.klimtKiss ? (
                  <>
                    <img
                      data-fluid-obstacle="monolith-img"
                      src={visualAssets.klimtKiss}
                      alt="El Beso, Gustav Klimt"
                      className="h-full w-[291%] max-w-none -translate-x-[31.5%] object-cover"
                    />
                    {/* Brillo solar dorado brillante en el borde superior de El Beso */}
                    <img
                      src={visualAssets.klimtKiss}
                      alt=""
                      aria-hidden="true"
                      className={`sun-rim-sweep pointer-events-none absolute inset-0 h-full w-[291%] max-w-none -translate-x-[31.5%] object-cover ${
                        isEffectActive ? 'sun-rim-constant' : ''
                      }`}
                      style={{
                        ...sunSweepStyle,
                        filter: `url(#hero-sun-top-rim-kiss) drop-shadow(0 0 ${sun.glowRadius}px rgba(255, 216, 77, 0.95))`,
                      }}
                    />
                  </>
                ) : (
                  <div className="h-full w-full bg-amber-400/70" />
                )}
              </div>

              {/* Plano 2 (z-20): Título "Tuyo" */}
              <div
                className="relative col-span-12 row-start-2 self-end z-20 flex h-[56.152cqw] w-full items-center justify-center md:absolute md:top-[2.993cqw] md:left-0"
              >
                <h1
                  data-hero="title"
                  data-fluid-obstacle="title"
                  className="hero-script-title will-change-transform"
                  style={{
                    fontSize: '55.664cqw',
                    lineHeight: '56.152cqw',
                  }}
                >
                  {siteContent.hero.title}
                </h1>

                <span
                  data-hero="title"
                  aria-hidden="true"
                  className={`hero-script-title sun-rim-sweep pointer-events-none absolute will-change-transform ${
                    isEffectActive ? 'sun-rim-constant' : ''
                  }`}
                  style={{
                    ...sunSweepStyle,
                    fontSize: '55.664cqw',
                    lineHeight: '56.152cqw',
                    color: '#FFFFFF',
                    textShadow: 'none',
                    filter: `url(#hero-sun-top-rim-title) drop-shadow(0 0 ${sun.glowRadius}px rgba(255, 252, 230, 0.9))`,
                  }}
                >
                  {siteContent.hero.title}
                </span>
              </div>

              {/* Plano 3 (z-30): Fragmento frontal de El Beso delante de "Tuyo" (#65:73) */}
              {visualAssets.klimtKiss && (
                <div
                  data-hero="kiss"
                  aria-hidden="true"
                  className="absolute top-0 left-1/2 z-30 h-full aspect-[238/672] -translate-x-1/2 will-change-transform md:aspect-auto md:w-[23.2422cqw]"
                >
                  <div
                    className="absolute overflow-hidden"
                    style={{
                      left: '57.9832%',
                      top: '34.9702%',
                      width: '42.0168%',
                      height: '22.3214%',
                    }}
                  >
                    <div
                      className="relative"
                      style={{
                        left: '-138%',
                        top: '-156.6667%',
                        width: '238%',
                        height: '448%',
                      }}
                    >
                      <img
                        src={visualAssets.klimtKiss}
                        alt=""
                        className="h-full w-[291%] max-w-none -translate-x-[31.5%] object-cover"
                      />
                      <img
                        src={visualAssets.klimtKiss}
                        alt=""
                        className={`sun-rim-sweep pointer-events-none absolute inset-0 h-full w-[291%] max-w-none -translate-x-[31.5%] object-cover ${
                          isEffectActive ? 'sun-rim-constant' : ''
                        }`}
                        style={{
                          ...sunSweepStyle,
                          filter: `url(#hero-sun-top-rim-kiss) drop-shadow(0 0 ${sun.glowRadius}px rgba(255, 216, 77, 0.95))`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 02 · Una sola transición de degradado a ancho completo que cierra en blanco sólido */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-[180px] w-full sm:h-[220px]"
        style={{
          background:
            'linear-gradient(180deg, rgba(255, 255, 255, 0) 0%, rgba(255, 255, 255, 0.35) 38%, rgba(255, 255, 255, 0.85) 72%, #FFFFFF 100%)',
        }}
      />
    </section>
  );
}
