import { useEffect, useRef, useState } from 'react';
import WebGLFluidEnhanced from 'webgl-fluid-enhanced';
import { prefersReducedMotion } from '@/lib/gsap';

export interface HeroFluidGasProps {
  skyImageUrl?: string;
}

export interface FluidGasSettings {
  layerOpacity: number;
  cloudThreshold: number;
  requireClick: boolean;
  densityDissipation: number;
  velocityDissipation: number;
  curl: number;
  splatRadius: number;
  splatForce: number;
  pressure: number;
  brightness: number;
  shading: boolean;
  bloom: boolean;
}

const DEFAULT_SETTINGS: FluidGasSettings = {
  layerOpacity: 0.6,
  cloudThreshold: 0.15,
  requireClick: false,
  densityDissipation: 2.6,
  velocityDissipation: 0.35,
  curl: 60,
  splatRadius: 0.51,
  splatForce: 1900,
  pressure: 1,
  brightness: 0.05,
  shading: true,
  bloom: false,
};

interface SliderRowProps {
  label: string;
  value: number;
  defaultValue: number;
  min: number;
  max: number;
  step: number;
  onChange: (next: number) => void;
}

function formatSliderNumber(num: number, step: number): string {
  if (Number.isInteger(step)) return String(num);
  const decimals = String(step).split('.')[1]?.length ?? 2;
  return num.toFixed(decimals);
}

function SliderRow({
  label,
  value,
  defaultValue,
  min,
  max,
  step,
  onChange,
}: SliderRowProps) {
  const defaultPercent = Math.max(
    0,
    Math.min(100, ((defaultValue - min) / (max - min)) * 100),
  );
  const isModified = Math.abs(value - defaultValue) > step * 0.25;

  return (
    <label className="flex flex-col gap-1 text-[11px]">
      <span className="flex items-center justify-between gap-2 text-[#F4EDDB]/90">
        <span>{label}</span>
        <span className="flex items-center gap-1.5 font-mono text-[10px]">
          <span className={isModified ? 'text-[#E6D4A6]' : 'text-[#F4EDDB]/75'}>
            {formatSliderNumber(value, step)}
          </span>
          {isModified && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                onChange(defaultValue);
              }}
              title={`Volver al valor por defecto (${formatSliderNumber(defaultValue, step)})`}
              className="cursor-pointer text-[9px] text-[#F4EDDB]/50 underline hover:text-[#E6D4A6]"
            >
              ({formatSliderNumber(defaultValue, step)})
            </button>
          )}
        </span>
      </span>

      <div className="relative flex h-4 items-center">
        {/* Marca visual vertical del valor por defecto */}
        <span
          aria-hidden="true"
          title={`Por defecto: ${formatSliderNumber(defaultValue, step)}`}
          className="pointer-events-none absolute top-1/2 z-0 h-3.5 w-[2px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#E6D4A6]/85 shadow-[0_0_4px_rgba(0,0,0,0.6)]"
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
 * Simulación Navier-Stokes (webgl-fluid-enhanced) de vapor blanco sobre el cielo.
 * - Solo inyecta vapor cuando el cursor pasa (o arrastra) sobre píxeles de nube
 *   detectados en una máscara offscreen de la imagen real del cielo (object-fit: cover).
 * - Una vez generado, el fluido y su inercia pueden expandirse libremente hacia el cielo azul.
 * - Incluye panel flotante de ajuste en tiempo real en la portada.
 */
export function HeroFluidGas({ skyImageUrl }: HeroFluidGasProps) {
  const outerRef = useRef<HTMLDivElement>(null);
  const simHostRef = useRef<HTMLDivElement>(null);
  const simInstanceRef = useRef<WebGLFluidEnhanced | null>(null);
  const settingsRef = useRef<FluidGasSettings>(DEFAULT_SETTINGS);

  const [isSupported, setIsSupported] = useState(false);
  const [settings, setSettings] = useState<FluidGasSettings>(DEFAULT_SETTINGS);
  const [panelOpen, setPanelOpen] = useState(true);
  const [copied, setCopied] = useState(false);

  // Mantener ref actualizada para leerla en pointermove sin reiniciar la simulación
  useEffect(() => {
    settingsRef.current = settings;
    const sim = simInstanceRef.current;
    if (!sim) return;

    sim.setConfig({
      densityDissipation: settings.densityDissipation,
      velocityDissipation: settings.velocityDissipation,
      curl: settings.curl,
      splatRadius: settings.splatRadius,
      splatForce: settings.splatForce,
      pressure: settings.pressure,
      brightness: settings.brightness,
      shading: settings.shading,
      bloom: settings.bloom,
    });
  }, [settings]);

  // Inicializar motor WebGL + máscara de nubes offscreen (solo desktop / puntero fino)
  useEffect(() => {
    const outer = outerRef.current;
    const host = simHostRef.current;
    if (!outer || !host) return;

    const finePointer = window.matchMedia('(pointer: fine)').matches;
    if (!finePointer || prefersReducedMotion()) return;

    setIsSupported(true);

    let sim: WebGLFluidEnhanced;
    try {
      sim = new WebGLFluidEnhanced(host);
    } catch {
      setIsSupported(false);
      return;
    }

    simInstanceRef.current = sim;

    // hover: false + pointer-events-none en el canvas: inyectamos splats manualmente
    // solo cuando el cursor toca una nube real, evitando generar vapor en cielo despejado.
    sim.setConfig({
      simResolution: 128,
      dyeResolution: 512,
      transparent: true,
      hover: false,
      colorful: false,
      colorPalette: ['#ffffff', '#f4f9ff', '#e4eef8'],
      sunrays: false,
      densityDissipation: settingsRef.current.densityDissipation,
      velocityDissipation: settingsRef.current.velocityDissipation,
      curl: settingsRef.current.curl,
      splatRadius: settingsRef.current.splatRadius,
      splatForce: settingsRef.current.splatForce,
      pressure: settingsRef.current.pressure,
      brightness: settingsRef.current.brightness,
      shading: settingsRef.current.shading,
      bloom: settingsRef.current.bloom,
      bloomIntensity: 0.35,
      bloomThreshold: 0.65,
    });

    sim.start();

    // --- Máscara de nubes offscreen (equivalente a CSS object-fit: cover) ---
    const MASK_W = 256;
    const MASK_H = 160;
    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = MASK_W;
    maskCanvas.height = MASK_H;
    const maskCtx = maskCanvas.getContext('2d', { willReadFrequently: true });
    let maskPixels: Uint8ClampedArray | null = null;
    let loadedSkyImg: HTMLImageElement | null = null;

    const rebuildCloudMask = () => {
      if (!maskCtx || !loadedSkyImg || !outer) return;
      const cw = Math.max(outer.clientWidth, 1);
      const ch = Math.max(outer.clientHeight, 1);
      const iw = loadedSkyImg.naturalWidth || 1;
      const ih = loadedSkyImg.naturalHeight || 1;

      const containerAspect = cw / ch;
      const imageAspect = iw / ih;

      let sx = 0;
      let sy = 0;
      let sw = iw;
      let sh = ih;

      if (containerAspect > imageAspect) {
        sh = iw / containerAspect;
        sy = (ih - sh) / 2;
      } else {
        sw = ih * containerAspect;
        sx = (iw - sw) / 2;
      }

      maskCtx.clearRect(0, 0, MASK_W, MASK_H);
      maskCtx.drawImage(loadedSkyImg, sx, sy, sw, sh, 0, 0, MASK_W, MASK_H);
      maskPixels = maskCtx.getImageData(0, 0, MASK_W, MASK_H).data;
    };

    if (skyImageUrl) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        loadedSkyImg = img;
        rebuildCloudMask();
      };
      img.src = skyImageUrl;
    }

    const getCloudScore = (normX: number, normY: number): number => {
      if (!maskPixels) return 0;
      const cx = Math.min(MASK_W - 1, Math.max(0, Math.floor(normX * MASK_W)));
      const cy = Math.min(MASK_H - 1, Math.max(0, Math.floor(normY * MASK_H)));

      // Promedio 3×3 para suavizar bordes finos de las nubes
      let sum = 0;
      let count = 0;
      for (let oy = -1; oy <= 1; oy++) {
        const py = Math.min(MASK_H - 1, Math.max(0, cy + oy));
        for (let ox = -1; ox <= 1; ox++) {
          const px = Math.min(MASK_W - 1, Math.max(0, cx + ox));
          const idx = (py * MASK_W + px) * 4;
          const r = maskPixels[idx] / 255;
          const b = maskPixels[idx + 2] / 255;
          const blueDominance = Math.max(0, b - r);
          // Cielo azul puro → negativo/cercano a 0; nubes blancas/grises → 0.45..0.98
          sum += r - blueDominance * 0.55;
          count += 1;
        }
      }
      return Math.max(0, Math.min(1, sum / count));
    };

    // --- Seguimiento del puntero e inyección selectiva de fluido ---
    let prevX: number | null = null;
    let prevY: number | null = null;
    let isPointerDown = false;
    let pausedByScroll = false;

    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return;
      isPointerDown = true;
      const rect = outer.getBoundingClientRect();
      prevX = event.clientX - rect.left;
      prevY = event.clientY - rect.top;
    };

    const onPointerUp = () => {
      isPointerDown = false;
    };

    const onPointerLeave = () => {
      prevX = null;
      prevY = null;
      isPointerDown = false;
    };

    const onPointerMove = (event: PointerEvent) => {
      if (pausedByScroll) return;
      if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return;

      const cfg = settingsRef.current;
      const rect = outer.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;

      if (prevX === null || prevY === null) {
        prevX = x;
        prevY = y;
        return;
      }

      const deltaX = x - prevX;
      const deltaY = y - prevY;
      prevX = x;
      prevY = y;

      if (cfg.requireClick && !isPointerDown) return;

      const dist = Math.hypot(deltaX, deltaY);
      if (dist < 1) return;

      const normX = x / rect.width;
      const normY = y / rect.height;
      const cloudScore = getCloudScore(normX, normY);

      // Si el cursor está sobre cielo despejado, NO inyectamos nuevo vapor;
      // el fluido existente sigue expandiéndose e inercialmente hacia el cielo.
      if (cloudScore < cfg.cloudThreshold) return;

      const intensity = Math.min(
        1,
        (cloudScore - cfg.cloudThreshold) / 0.28,
      );

      // En webgl-fluid-enhanced v0.8.0, splatAtLocation divide X entre canvas.width (físico)
      // e Y entre canvas.clientHeight (CSS), por lo que escalamos X por dpr para alinear 1:1.
      const canvas = host.querySelector('canvas');
      const dprScaleX =
        canvas && canvas.clientWidth > 0
          ? canvas.width / canvas.clientWidth
          : window.devicePixelRatio || 1;

      const dx = (deltaX / rect.width) * cfg.splatForce * (0.45 + intensity * 0.55);
      const dy = -(deltaY / rect.height) * cfg.splatForce * (0.45 + intensity * 0.55);

      sim.splatAtLocation(x * dprScaleX, y, dx, dy);
    };

    const hostSection = outer.closest('section') ?? outer;
    hostSection.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    hostSection.addEventListener('pointermove', onPointerMove, { passive: true });
    hostSection.addEventListener('pointerleave', onPointerLeave, { passive: true });

    const ro = new ResizeObserver(rebuildCloudMask);
    ro.observe(outer);

    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries[0]?.isIntersecting ?? true;
        if (!visible && !pausedByScroll) {
          pausedByScroll = true;
          sim.togglePause(false);
        } else if (visible && pausedByScroll) {
          pausedByScroll = false;
          sim.togglePause(false);
        }
      },
      { threshold: 0.01 },
    );
    io.observe(outer);

    return () => {
      hostSection.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      hostSection.removeEventListener('pointermove', onPointerMove);
      hostSection.removeEventListener('pointerleave', onPointerLeave);
      ro.disconnect();
      io.disconnect();
      sim.stop();
      host.innerHTML = '';
      simInstanceRef.current = null;
    };
  }, [skyImageUrl]);

  const updateField = <K extends keyof FluidGasSettings>(
    key: K,
    val: FluidGasSettings[K],
  ) => {
    setSettings((prev) => ({ ...prev, [key]: val }));
  };

  const handleCopyConfig = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(settings, null, 2));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <>
      {/* Contenedor absoluto; pointer-events-none para controlar nosotros qué píxeles generan fluido */}
      <div
        ref={outerRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[5] overflow-hidden"
        style={{
          opacity: settings.layerOpacity,
          mixBlendMode: 'screen',
        }}
      >
        <div ref={simHostRef} className="h-full w-full" />
      </div>

      {/* Panel flotante de calibración en vivo sobre la portada */}
      {isSupported && (
        <aside
          aria-label="Controles de simulación de nubes"
          onPointerDown={(e) => e.stopPropagation()}
          onPointerMove={(e) => e.stopPropagation()}
          className="pointer-events-auto absolute top-4 right-4 z-40 w-[276px] select-text rounded-xl border border-white/25 bg-[#16241E]/85 p-3.5 text-[#F4EDDB] shadow-[0_12px_32px_rgba(0,0,0,0.32)] backdrop-blur-md"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-medium tracking-[0.12em] uppercase">
              Vapor · Solo nubes
            </span>
            <button
              type="button"
              onClick={() => setPanelOpen((o) => !o)}
              className="cursor-pointer rounded border border-white/25 px-2 py-0.5 font-mono text-[10px] hover:bg-white/10"
            >
              {panelOpen ? 'Minimizar' : 'Abrir'}
            </button>
          </div>

          {panelOpen && (
            <div className="mt-3 flex flex-col gap-2.5">
              <SliderRow
                label="Umbral de nube (máscara)"
                value={settings.cloudThreshold}
                defaultValue={DEFAULT_SETTINGS.cloudThreshold}
                min={0.05}
                max={0.85}
                step={0.01}
                onChange={(v) => updateField('cloudThreshold', v)}
              />
              <SliderRow
                label="Opacidad de capa"
                value={settings.layerOpacity}
                defaultValue={DEFAULT_SETTINGS.layerOpacity}
                min={0.05}
                max={1}
                step={0.05}
                onChange={(v) => updateField('layerOpacity', v)}
              />
              <SliderRow
                label="Disipación de humo"
                value={settings.densityDissipation}
                defaultValue={DEFAULT_SETTINGS.densityDissipation}
                min={0.1}
                max={6}
                step={0.1}
                onChange={(v) => updateField('densityDissipation', v)}
              />
              <SliderRow
                label="Freno / Inercia"
                value={settings.velocityDissipation}
                defaultValue={DEFAULT_SETTINGS.velocityDissipation}
                min={0.05}
                max={3}
                step={0.05}
                onChange={(v) => updateField('velocityDissipation', v)}
              />
              <SliderRow
                label="Remolinos (Curl)"
                value={settings.curl}
                defaultValue={DEFAULT_SETTINGS.curl}
                min={0}
                max={100}
                step={1}
                onChange={(v) => updateField('curl', v)}
              />
              <SliderRow
                label="Radio de nube"
                value={settings.splatRadius}
                defaultValue={DEFAULT_SETTINGS.splatRadius}
                min={0.05}
                max={0.9}
                step={0.01}
                onChange={(v) => updateField('splatRadius', v)}
              />
              <SliderRow
                label="Fuerza del cursor"
                value={settings.splatForce}
                defaultValue={DEFAULT_SETTINGS.splatForce}
                min={300}
                max={9000}
                step={100}
                onChange={(v) => updateField('splatForce', v)}
              />
              <SliderRow
                label="Presión / Expansión"
                value={settings.pressure}
                defaultValue={DEFAULT_SETTINGS.pressure}
                min={0.05}
                max={1}
                step={0.01}
                onChange={(v) => updateField('pressure', v)}
              />
              <SliderRow
                label="Brillo del vapor"
                value={settings.brightness}
                defaultValue={DEFAULT_SETTINGS.brightness}
                min={0.01}
                max={0.6}
                step={0.01}
                onChange={(v) => updateField('brightness', v)}
              />

              <div className="mt-1 grid grid-cols-2 gap-2 border-t border-white/15 pt-2 text-[11px]">
                <label className="col-span-2 flex cursor-pointer items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={settings.requireClick}
                    onChange={(e) => updateField('requireClick', e.target.checked)}
                    className="accent-[#E6D4A6]"
                  />
                  <span>Solo al arrastrar con clic</span>
                </label>
                <label className="flex cursor-pointer items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={settings.shading}
                    onChange={(e) => updateField('shading', e.target.checked)}
                    className="accent-[#E6D4A6]"
                  />
                  <span>Volumen 3D</span>
                </label>
                <label className="flex cursor-pointer items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={settings.bloom}
                    onChange={(e) => updateField('bloom', e.target.checked)}
                    className="accent-[#E6D4A6]"
                  />
                  <span>Bloom</span>
                </label>
              </div>

              <div className="mt-1 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSettings(DEFAULT_SETTINGS)}
                  className="flex-1 cursor-pointer rounded border border-white/20 py-1 font-mono text-[10px] hover:bg-white/10"
                >
                  Reset
                </button>
                <button
                  type="button"
                  onClick={handleCopyConfig}
                  className="flex-1 cursor-pointer rounded bg-[#E6D4A6] py-1 font-mono text-[10px] font-medium text-[#1A1714] hover:bg-[#F9F0D9]"
                >
                  {copied ? '¡Copiado!' : 'Copiar JSON'}
                </button>
              </div>
            </div>
          )}
        </aside>
      )}
    </>
  );
}
