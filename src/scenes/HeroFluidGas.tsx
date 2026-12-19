import { useEffect, useRef, useState } from 'react';
import { FluidObstacleSolver } from '@/lib/fluidObstacleSolver';
import { prefersReducedMotion } from '@/lib/gsap';

export interface HeroFluidGasProps {
  skyImageUrl?: string;
  monolithImageUrl?: string;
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
  showObstacles: boolean;
}

const SHOW_CONTROLS_PANEL = false;
const SHOW_FLOW_CONTROLS = false;

export interface CornerFlowSettings {
  enabled: boolean;
  intervalSec: number;
  strokeDurationSec: number;
  strokeLength: number;
  angleDeg: number;
  angleSpreadDeg: number;
  offsetX: number;
  offsetY: number;
  forceMultiplier: number;
  intensity: number;
  alternate: boolean;
}

const DEFAULT_OUTER_FLOW: CornerFlowSettings = {
  enabled: true,
  intervalSec: 0.1,
  strokeDurationSec: 1.04,
  strokeLength: 0.085,
  angleDeg: 42,
  angleSpreadDeg: 18,
  offsetX: 0.025,
  offsetY: 0.93,
  forceMultiplier: 0.75,
  intensity: 0.4,
  alternate: true,
};

const DEFAULT_INNER_FLOW: CornerFlowSettings = {
  enabled: true,
  intervalSec: 0.1,
  strokeDurationSec: 1.04,
  strokeLength: 0.085,
  angleDeg: 34,
  angleSpreadDeg: 22,
  offsetX: 0.25,
  offsetY: 0.93,
  forceMultiplier: 1.2,
  intensity: 0.4,
  alternate: true,
};

const DEFAULT_SETTINGS: FluidGasSettings = {
  layerOpacity: 0.85,
  cloudThreshold: 0.05,
  requireClick: false,
  densityDissipation: 3.4,
  velocityDissipation: 0.05,
  curl: 69,
  splatRadius: 0.56,
  splatForce: 2700,
  pressure: 1,
  brightness: 0.06,
  shading: true,
  showObstacles: false,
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
 * Simulación Navier-Stokes propia con:
 * - Inyección selectiva solo sobre píxeles de nube (máscara offscreen del cielo).
 * - Bordes de pantalla abiertos (el gas sale libremente en lugar de rebotar).
 * - Colisión física real contra la silueta alfa completa de El Beso y los trazos
 *   vectoriales de toda la palabra "Tuyo" (Pinyon Script).
 * - Respaldo de la versión anterior en HeroFluidGas.backup.tsx.
 */
export function HeroFluidGas({
  skyImageUrl,
  monolithImageUrl,
}: HeroFluidGasProps) {
  const outerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const solverRef = useRef<FluidObstacleSolver | null>(null);
  const settingsRef = useRef<FluidGasSettings>(DEFAULT_SETTINGS);
  const outerFlowRef = useRef<CornerFlowSettings>(DEFAULT_OUTER_FLOW);
  const innerFlowRef = useRef<CornerFlowSettings>(DEFAULT_INNER_FLOW);

  const [isSupported, setIsSupported] = useState(false);
  const [settings, setSettings] = useState<FluidGasSettings>(DEFAULT_SETTINGS);
  const [outerFlow, setOuterFlow] =
    useState<CornerFlowSettings>(DEFAULT_OUTER_FLOW);
  const [innerFlow, setInnerFlow] =
    useState<CornerFlowSettings>(DEFAULT_INNER_FLOW);
  const [activeFlowTab, setActiveFlowTab] = useState<'outer' | 'inner'>('outer');
  const [panelOpen, setPanelOpen] = useState(true);
  const [flowPanelOpen, setFlowPanelOpen] = useState(true);
  const [copied, setCopied] = useState(false);
  const [flowCopied, setFlowCopied] = useState(false);

  useEffect(() => {
    outerFlowRef.current = outerFlow;
  }, [outerFlow]);

  useEffect(() => {
    innerFlowRef.current = innerFlow;
  }, [innerFlow]);

  useEffect(() => {
    settingsRef.current = settings;
    solverRef.current?.setConfig({
      densityDissipation: settings.densityDissipation,
      velocityDissipation: settings.velocityDissipation,
      curl: settings.curl,
      splatRadius: settings.splatRadius,
      pressure: settings.pressure,
      brightness: settings.brightness,
      shading: settings.shading,
      showObstacles: settings.showObstacles,
    });
  }, [settings]);

  useEffect(() => {
    const outer = outerRef.current;
    const canvas = canvasRef.current;
    if (!outer || !canvas) return;

    const finePointer = window.matchMedia('(pointer: fine)').matches;
    if (prefersReducedMotion()) return;

    const isTabletTouch = !finePointer && window.innerWidth >= 768;
    const isMobileTouch = !finePointer && !isTabletTouch;

    setIsSupported(true);

    let solver: FluidObstacleSolver;
    try {
      solver = new FluidObstacleSolver(canvas, {
        simResolution: isMobileTouch ? 112 : isTabletTouch ? 144 : 192,
        dyeResolution: isMobileTouch ? 256 : isTabletTouch ? 384 : 512,
        densityDissipation: settingsRef.current.densityDissipation,
        velocityDissipation: settingsRef.current.velocityDissipation,
        pressure: settingsRef.current.pressure,
        pressureIterations: isMobileTouch ? 12 : isTabletTouch ? 15 : 22,
        curl: settingsRef.current.curl,
        splatRadius: settingsRef.current.splatRadius,
        shading: isMobileTouch ? false : settingsRef.current.shading,
        brightness: settingsRef.current.brightness,
        showObstacles: settingsRef.current.showObstacles,
      });
    } catch {
      setIsSupported(false);
      return;
    }

    solverRef.current = solver;
    solver.start();

    const hostSection = outer.closest('section') ?? outer;

    // --- 1. Máscara de nubes offscreen (object-fit: cover) ---
    const MASK_W = 256;
    const MASK_H = 160;
    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = MASK_W;
    maskCanvas.height = MASK_H;
    const maskCtx = maskCanvas.getContext('2d', { willReadFrequently: true });
    let maskPixels: Uint8ClampedArray | null = null;
    let loadedSkyImg: HTMLImageElement | null = null;

    const rebuildCloudMask = () => {
      if (!maskCtx || !loadedSkyImg) return;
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

    // --- 2. Máscara de obstáculos sólidos (silueta alfa de El Beso + trazos de "Tuyo") ---
    const obsCanvas = document.createElement('canvas');
    const obsCtx = obsCanvas.getContext('2d', { willReadFrequently: true });
    let loadedMonolithImg: HTMLImageElement | null = null;

    const rebuildObstacleMask = () => {
      if (!obsCtx) return;
      const outerRect = outer.getBoundingClientRect();
      if (outerRect.width < 10 || outerRect.height < 10) return;

      const obsW = 768;
      const obsH = Math.max(192, Math.round(obsW * (outerRect.height / outerRect.width)));
      obsCanvas.width = obsW;
      obsCanvas.height = obsH;

      const scaleX = obsW / outerRect.width;
      const scaleY = obsH / outerRect.height;

      obsCtx.setTransform(1, 0, 0, 1, 0, 0);
      obsCtx.clearRect(0, 0, obsW, obsH);

      // A) Silueta alfa completa de El Beso recortada exactamente como en el DOM
      const monolithEl = hostSection.querySelector<HTMLElement>(
        '[data-fluid-obstacle="monolith"]',
      );
      const monolithImgEl = hostSection.querySelector<HTMLElement>(
        '[data-fluid-obstacle="monolith-img"]',
      );
      if (monolithEl && monolithImgEl && loadedMonolithImg) {
        const mRect = monolithEl.getBoundingClientRect();
        const iRect = monolithImgEl.getBoundingClientRect();

        obsCtx.save();
        obsCtx.beginPath();
        obsCtx.rect(
          (mRect.left - outerRect.left) * scaleX,
          (mRect.top - outerRect.top) * scaleY,
          mRect.width * scaleX,
          mRect.height * scaleY,
        );
        obsCtx.clip();

        obsCtx.drawImage(
          loadedMonolithImg,
          (iRect.left - outerRect.left) * scaleX,
          (iRect.top - outerRect.top) * scaleY,
          iRect.width * scaleX,
          iRect.height * scaleY,
        );
        obsCtx.restore();
      }

      // B) Trazos vectoriales reales de "Tuyo" usando la línea base tipográfica exacta (W3C half-leading)
      const titleEl = hostSection.querySelector<HTMLElement>(
        '[data-fluid-obstacle="title"]',
      );
      if (titleEl && titleEl.textContent) {
        const text = titleEl.textContent;
        const tRect = titleEl.getBoundingClientRect();
        const cs = window.getComputedStyle(titleEl);
        const fontSizePx = parseFloat(cs.fontSize) || 120;

        // Dibujar directamente en coordenadas CSS escaladas para eliminar cualquier desfase de redondeo
        obsCtx.save();
        obsCtx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
        obsCtx.font = `${cs.fontStyle} ${cs.fontWeight} ${fontSizePx}px ${cs.fontFamily}`;
        obsCtx.textAlign = 'left';
        obsCtx.textBaseline = 'alphabetic';

        const metrics = obsCtx.measureText(text);
        const fontAscent = metrics.fontBoundingBoxAscent ?? fontSizePx * 0.78;
        const fontDescent = metrics.fontBoundingBoxDescent ?? fontSizePx * 0.22;
        const halfLeading = (tRect.height - (fontAscent + fontDescent)) / 2;

        // El texto en el DOM arranca exactamente en tRect.left (text-shadow no altera tRect)
        // y si hay pequeño ajuste de ancho entre avance de canvas y DOM, centramos el avance
        const advanceWidth = metrics.width;
        const drawX =
          tRect.left - outerRect.left + (tRect.width - advanceWidth) / 2;
        const drawY = tRect.top - outerRect.top + halfLeading + fontAscent;

        obsCtx.fillStyle = '#ffffff';
        obsCtx.strokeStyle = '#ffffff';
        // Refuerzo mínimo para que los trazos más finos de Pinyon Script bloqueen el gas
        obsCtx.lineWidth = Math.max(2, fontSizePx * 0.014);
        obsCtx.lineJoin = 'round';
        obsCtx.strokeText(text, drawX, drawY);
        obsCtx.fillText(text, drawX, drawY);
        obsCtx.restore();
      }

      // Binarizar canal R (255 = sólido, 0 = aire)
      const imgData = obsCtx.getImageData(0, 0, obsW, obsH);
      const data = imgData.data;
      for (let i = 0; i < data.length; i += 4) {
        const isSolid = data[i + 3] > 64 ? 255 : 0;
        data[i] = isSolid;
        data[i + 1] = isSolid;
        data[i + 2] = isSolid;
        data[i + 3] = 255;
      }
      obsCtx.putImageData(imgData, 0, 0);
      solver.setObstacles(obsCanvas);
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

    if (monolithImageUrl) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        loadedMonolithImg = img;
        rebuildObstacleMask();
      };
      img.src = monolithImageUrl;
    }

    let rebuildRaf = 0;
    const scheduleRebuild = () => {
      window.cancelAnimationFrame(rebuildRaf);
      rebuildRaf = window.requestAnimationFrame(() => {
        rebuildCloudMask();
        rebuildObstacleMask();
      });
    };

    document.fonts?.load('400 120px "Pinyon Script"').then(scheduleRebuild).catch(() => {});
    document.fonts?.ready.then(scheduleRebuild).catch(() => {});
    const ro = new ResizeObserver(scheduleRebuild);
    ro.observe(outer);

    const getCloudScore = (normX: number, normY: number): number => {
      if (!maskPixels) return 0;
      const cx = Math.min(MASK_W - 1, Math.max(0, Math.floor(normX * MASK_W)));
      const cy = Math.min(MASK_H - 1, Math.max(0, Math.floor(normY * MASK_H)));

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
          sum += r - blueDominance * 0.55;
          count += 1;
        }
      }
      return Math.max(0, Math.min(1, sum / count));
    };

    // --- 3. Seguimiento del puntero e inyección selectiva ---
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

      if (cloudScore < cfg.cloudThreshold) return;

      const intensity = Math.min(1, (cloudScore - cfg.cloudThreshold) / 0.28);
      const dx = (deltaX / rect.width) * cfg.splatForce * (0.45 + intensity * 0.55);
      const dy = -(deltaY / rect.height) * cfg.splatForce * (0.45 + intensity * 0.55);

      solver.splat(normX, normY, dx, dy, intensity);
    };

    if (finePointer) {
      hostSection.addEventListener('pointerdown', onPointerDown, { passive: true });
      window.addEventListener('pointerup', onPointerUp, { passive: true });
      hostSection.addEventListener('pointermove', onPointerMove, { passive: true });
      hostSection.addEventListener('pointerleave', onPointerLeave, { passive: true });
    }

    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries[0]?.isIntersecting ?? true;
        pausedByScroll = !visible;
        solver.setPaused(!visible);
      },
      { threshold: 0.01 },
    );
    io.observe(outer);

    // --- 4. Pulsos simulados de mouse desde las esquinas inferiores (izq y der) ---
    interface ActiveStroke {
      startX: number;
      startY: number;
      prevX: number;
      prevY: number;
      dirX: number;
      dirY: number;
      length: number;
      elapsed: number;
      duration: number;
      forceMult: number;
      intensity: number;
    }

    const activeStrokes: ActiveStroke[] = [];
    const emitterState = {
      outer: { timer: 0.1, nextSide: 'left' as 'left' | 'right' },
      inner: { timer: 0.15, nextSide: 'right' as 'left' | 'right' },
    };

    const launchCornerStroke = (side: 'left' | 'right', fc: CornerFlowSettings) => {
      const jitterDeg = (Math.random() - 0.5) * 2 * fc.angleSpreadDeg;
      const rad = ((fc.angleDeg + jitterDeg) * Math.PI) / 180;
      const dirX = side === 'left' ? Math.cos(rad) : -Math.cos(rad);
      const dirY = -Math.sin(rad); // En pantalla, Y disminuye hacia arriba
      const startX =
        side === 'left'
          ? fc.offsetX + (Math.random() - 0.5) * 0.015
          : 1 - fc.offsetX + (Math.random() - 0.5) * 0.015;
      const startY = Math.min(0.995, fc.offsetY + (Math.random() - 0.5) * 0.015);

      activeStrokes.push({
        startX,
        startY,
        prevX: startX,
        prevY: startY,
        dirX,
        dirY,
        length: fc.strokeLength * (0.85 + Math.random() * 0.3),
        elapsed: 0,
        duration: Math.max(0.05, fc.strokeDurationSec),
        forceMult: fc.forceMultiplier,
        intensity: fc.intensity,
      });
    };

    const stepEmitter = (
      state: { timer: number; nextSide: 'left' | 'right' },
      fc: CornerFlowSettings,
      dt: number,
    ) => {
      if (!fc.enabled) return;
      state.timer -= dt;
      if (state.timer <= 0) {
        state.timer = Math.max(0.08, fc.intervalSec);
        if (fc.alternate) {
          launchCornerStroke(state.nextSide, fc);
          state.nextSide = state.nextSide === 'left' ? 'right' : 'left';
        } else {
          launchCornerStroke('left', fc);
          launchCornerStroke('right', fc);
        }
      }
    };

    let flowRaf = 0;
    let lastFlowTime = performance.now();

    const tickCornerFlows = (now: number) => {
      const dt = Math.min((now - lastFlowTime) / 1000, 0.05);
      lastFlowTime = now;

      const cfg = settingsRef.current;

      if (!pausedByScroll) {
        if (!isMobileTouch) {
          stepEmitter(emitterState.outer, outerFlowRef.current, dt);
        }
        stepEmitter(emitterState.inner, innerFlowRef.current, dt);

        for (let i = activeStrokes.length - 1; i >= 0; i--) {
          const st = activeStrokes[i];
          st.elapsed += dt;
          const p = Math.min(1, st.elapsed / st.duration);
          // Curva suave ease-out para cada desplazamiento de mouse simulado
          const eased = 1 - Math.pow(1 - p, 2);
          const curX = Math.min(0.995, Math.max(0.005, st.startX + st.dirX * st.length * eased));
          const curY = Math.min(0.995, Math.max(0.005, st.startY + st.dirY * st.length * eased));

          const deltaX = curX - st.prevX;
          const deltaY = curY - st.prevY;
          st.prevX = curX;
          st.prevY = curY;

          const envelope = Math.sin(p * Math.PI);
          const dx = deltaX * cfg.splatForce * st.forceMult;
          const dy = -deltaY * cfg.splatForce * st.forceMult;

          solver.splat(curX, curY, dx, dy, st.intensity * envelope);

          if (p >= 1) {
            activeStrokes.splice(i, 1);
          }
        }
      }

      flowRaf = window.requestAnimationFrame(tickCornerFlows);
    };

    flowRaf = window.requestAnimationFrame(tickCornerFlows);

    scheduleRebuild();
    // Re-sincronizar máscara cuando terminan las entradas de El Beso (2.1s) y "Tuyo" (2.85s)
    const postKissTimer = window.setTimeout(scheduleRebuild, 2200);
    const postTitleTimer = window.setTimeout(scheduleRebuild, 2950);

    return () => {
      window.cancelAnimationFrame(flowRaf);
      window.clearTimeout(postKissTimer);
      window.clearTimeout(postTitleTimer);
      window.cancelAnimationFrame(rebuildRaf);
      if (finePointer) {
        hostSection.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('pointerup', onPointerUp);
        hostSection.removeEventListener('pointermove', onPointerMove);
        hostSection.removeEventListener('pointerleave', onPointerLeave);
      }
      ro.disconnect();
      io.disconnect();
      solver.destroy();
      solverRef.current = null;
    };
  }, [skyImageUrl, monolithImageUrl]);

  const updateField = <K extends keyof FluidGasSettings>(
    key: K,
    val: FluidGasSettings[K],
  ) => {
    setSettings((prev) => ({ ...prev, [key]: val }));
  };

  const activeFlow = activeFlowTab === 'outer' ? outerFlow : innerFlow;
  const activeFlowDefault =
    activeFlowTab === 'outer' ? DEFAULT_OUTER_FLOW : DEFAULT_INNER_FLOW;

  const updateFlowField = <K extends keyof CornerFlowSettings>(
    key: K,
    val: CornerFlowSettings[K],
  ) => {
    if (activeFlowTab === 'outer') {
      setOuterFlow((prev) => ({ ...prev, [key]: val }));
    } else {
      setInnerFlow((prev) => ({ ...prev, [key]: val }));
    }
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

  const handleCopyFlowConfig = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(activeFlow, null, 2));
      setFlowCopied(true);
      window.setTimeout(() => setFlowCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <>
      <div
        ref={outerRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[15] overflow-hidden"
        style={{
          opacity: settings.layerOpacity,
          mixBlendMode: 'screen',
        }}
      >
        <canvas ref={canvasRef} className="block h-full w-full" />
      </div>

      {/* Panel de calibración para los emisores de las esquinas inferiores */}
      {SHOW_FLOW_CONTROLS && isSupported && (
        <aside
          aria-label="Controles de flujo en esquinas"
          onPointerDown={(e) => e.stopPropagation()}
          onPointerMove={(e) => e.stopPropagation()}
          className="pointer-events-auto absolute top-4 right-4 z-40 w-[276px] select-text rounded-xl border border-white/25 bg-[#16241E]/85 p-3.5 text-[#F4EDDB] shadow-[0_12px_32px_rgba(0,0,0,0.32)] backdrop-blur-md"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-medium tracking-[0.12em] uppercase">
              Vapor · Esquinas
            </span>
            <button
              type="button"
              onClick={() => setFlowPanelOpen((o) => !o)}
              className="cursor-pointer rounded border border-white/25 px-2 py-0.5 font-mono text-[10px] hover:bg-white/10"
            >
              {flowPanelOpen ? 'Minimizar' : 'Abrir'}
            </button>
          </div>

          {flowPanelOpen && (
            <div className="mt-3 flex flex-col gap-2">
              {/* Pestañas Exteriores / Interiores */}
              <div className="grid grid-cols-2 gap-1 rounded-lg bg-black/25 p-1 font-mono text-[10px]">
                <button
                  type="button"
                  onClick={() => setActiveFlowTab('outer')}
                  className={`cursor-pointer rounded py-1 transition-colors ${
                    activeFlowTab === 'outer'
                      ? 'bg-[#E6D4A6] font-medium text-[#1A1714]'
                      : 'text-[#F4EDDB]/75 hover:text-[#F4EDDB]'
                  }`}
                >
                  Exteriores
                </button>
                <button
                  type="button"
                  onClick={() => setActiveFlowTab('inner')}
                  className={`cursor-pointer rounded py-1 transition-colors ${
                    activeFlowTab === 'inner'
                      ? 'bg-[#E6D4A6] font-medium text-[#1A1714]'
                      : 'text-[#F4EDDB]/75 hover:text-[#F4EDDB]'
                  }`}
                >
                  Interiores
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 text-[11px]">
                <label className="flex cursor-pointer items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={activeFlow.enabled}
                    onChange={(e) => updateFlowField('enabled', e.target.checked)}
                    className="accent-[#E6D4A6]"
                  />
                  <span>Activo</span>
                </label>
                <label className="flex cursor-pointer items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={activeFlow.alternate}
                    onChange={(e) => updateFlowField('alternate', e.target.checked)}
                    className="accent-[#E6D4A6]"
                  />
                  <span>Alternar lados</span>
                </label>
              </div>

              <SliderRow
                label="Intervalo (s)"
                value={activeFlow.intervalSec}
                defaultValue={activeFlowDefault.intervalSec}
                min={0.1}
                max={3}
                step={0.05}
                onChange={(v) => updateFlowField('intervalSec', v)}
              />
              <SliderRow
                label="Duración trazo (s)"
                value={activeFlow.strokeDurationSec}
                defaultValue={activeFlowDefault.strokeDurationSec}
                min={0.08}
                max={1.5}
                step={0.02}
                onChange={(v) => updateFlowField('strokeDurationSec', v)}
              />
              <SliderRow
                label="Longitud trazo"
                value={activeFlow.strokeLength}
                defaultValue={activeFlowDefault.strokeLength}
                min={0.01}
                max={0.35}
                step={0.005}
                onChange={(v) => updateFlowField('strokeLength', v)}
              />
              <SliderRow
                label="Ángulo (°)"
                value={activeFlow.angleDeg}
                defaultValue={activeFlowDefault.angleDeg}
                min={5}
                max={88}
                step={1}
                onChange={(v) => updateFlowField('angleDeg', v)}
              />
              <SliderRow
                label="Variación ángulo (±°)"
                value={activeFlow.angleSpreadDeg}
                defaultValue={activeFlowDefault.angleSpreadDeg}
                min={0}
                max={45}
                step={1}
                onChange={(v) => updateFlowField('angleSpreadDeg', v)}
              />
              <SliderRow
                label="Posición X (margen)"
                value={activeFlow.offsetX}
                defaultValue={activeFlowDefault.offsetX}
                min={0}
                max={0.45}
                step={0.005}
                onChange={(v) => updateFlowField('offsetX', v)}
              />
              <SliderRow
                label="Posición Y (altura)"
                value={activeFlow.offsetY}
                defaultValue={activeFlowDefault.offsetY}
                min={0.7}
                max={1}
                step={0.005}
                onChange={(v) => updateFlowField('offsetY', v)}
              />
              <SliderRow
                label="Fuerza (mult.)"
                value={activeFlow.forceMultiplier}
                defaultValue={activeFlowDefault.forceMultiplier}
                min={0.05}
                max={2}
                step={0.05}
                onChange={(v) => updateFlowField('forceMultiplier', v)}
              />
              <SliderRow
                label="Intensidad / Densidad"
                value={activeFlow.intensity}
                defaultValue={activeFlowDefault.intensity}
                min={0.05}
                max={1}
                step={0.05}
                onChange={(v) => updateFlowField('intensity', v)}
              />

              <div className="mt-1 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (activeFlowTab === 'outer') {
                      setOuterFlow(DEFAULT_OUTER_FLOW);
                    } else {
                      setInnerFlow(DEFAULT_INNER_FLOW);
                    }
                  }}
                  className="flex-1 cursor-pointer rounded border border-white/20 py-1 font-mono text-[10px] hover:bg-white/10"
                >
                  Reset
                </button>
                <button
                  type="button"
                  onClick={handleCopyFlowConfig}
                  className="flex-1 cursor-pointer rounded bg-[#E6D4A6] py-1 font-mono text-[10px] font-medium text-[#1A1714] hover:bg-[#F9F0D9]"
                >
                  {flowCopied ? '¡Copiado!' : 'Copiar JSON'}
                </button>
              </div>
            </div>
          )}
        </aside>
      )}

      {/* Panel flotante de calibración oculto por defecto (cambiar SHOW_CONTROLS_PANEL a true para reutilizar) */}
      {SHOW_CONTROLS_PANEL && isSupported && (
        <aside
          aria-label="Controles de simulación de nubes"
          onPointerDown={(e) => e.stopPropagation()}
          onPointerMove={(e) => e.stopPropagation()}
          className="pointer-events-auto absolute top-4 right-4 z-40 w-[276px] select-text rounded-xl border border-white/25 bg-[#16241E]/85 p-3.5 text-[#F4EDDB] shadow-[0_12px_32px_rgba(0,0,0,0.32)] backdrop-blur-md"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-medium tracking-[0.12em] uppercase">
              Vapor · Colisión activa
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
                min={0}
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
                min={0}
                max={3}
                step={0.01}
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
                    checked={settings.showObstacles}
                    onChange={(e) => updateField('showObstacles', e.target.checked)}
                    className="accent-[#E6D4A6]"
                  />
                  <span>Ver máscara</span>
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
