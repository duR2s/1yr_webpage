import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type TouchEvent,
} from 'react';
import { ImagePlus, Pencil, Plus, X } from 'lucide-react';
import { gsap, prefersReducedMotion } from '@/lib/gsap';
import { siteContent, type GalleryMemory } from '@/data/content';
import { FramedMemoryArtwork } from '@/components/GalleryFrameArtwork';
import {
  AddMemoryModal,
  LOCAL_MEMORIES_STORAGE_KEY,
} from '@/components/AddMemoryModal';
import { getCachedPasscode } from '@/lib/galleryAuth';

function getCircularOffset(index: number, active: number, total: number): number {
  let diff = (index - active + total) % total;
  if (diff > total / 2) diff -= total;
  return diff;
}

function readLocalMemories(): GalleryMemory[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_MEMORIES_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as GalleryMemory[]) : [];
  } catch {
    return [];
  }
}

interface ExitingGhostState {
  key: number;
  memory: GalleryMemory;
  index: number;
  fromSlot: -1 | 1;
}

/**
 * 04 · Galería: carrusel de marcos con traslación real de entrada y de salida.
 * - Al avanzar o retroceder, el marco que abandona la vista se traslada hacia afuera
 *   por su extremo mientras un marco nuevo entra trasladándose por el extremo opuesto.
 * - Escala calibrada con svh + ancla data-snap="center" para que la foto activa y su
 *   texto descriptivo se vean completos de un solo vistazo.
 */
export function GallerySection({
  passcode = '',
  onExpandedChange,
}: {
  passcode?: string;
  onExpandedChange?: (expanded: boolean) => void;
} = {}) {
  const [uploadedMemories, setUploadedMemories] = useState<GalleryMemory[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [editingMemory, setEditingMemory] = useState<GalleryMemory | null>(null);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  const memories = useMemo(
    () => [...siteContent.gallery.memories, ...uploadedMemories],
    [uploadedMemories],
  );
  const total = memories.length;
  const [activeIndex, setActiveIndex] = useState(0);
  const [stageWidth, setStageWidth] = useState(1248);
  const [exitingGhost, setExitingGhost] = useState<ExitingGhostState | null>(
    null,
  );

  // Cargar recuerdos persistidos en Vercel Blob (o localStorage si vite dev no expone /api/memories)
  useEffect(() => {
    let cancelled = false;

    const loadPersisted = async () => {
      try {
        const activePasscode = passcode || getCachedPasscode();
        const response = await fetch('/api/memories', {
          cache: 'no-store',
          headers: activePasscode
            ? { 'x-gallery-passcode': activePasscode }
            : undefined,
        });
        const contentType = response.headers.get('content-type') ?? '';
        if (!response.ok || !contentType.includes('application/json')) {
          if (!cancelled && response.status !== 401) {
            const local = readLocalMemories();
            if (local.length > 0) {
              prevOffsetsRef.current = null;
              setUploadedMemories(local);
            }
          }
          return;
        }

        const payload = (await response.json()) as {
          memories?: GalleryMemory[];
        };
        if (!cancelled && Array.isArray(payload.memories)) {
          prevOffsetsRef.current = null;
          setUploadedMemories(payload.memories);
        }
      } catch {
        if (!cancelled) {
          const local = readLocalMemories();
          if (local.length > 0) {
            prevOffsetsRef.current = null;
            setUploadedMemories(local);
          }
        }
      }
    };

    void loadPersisted();
    return () => {
      cancelled = true;
    };
  }, [passcode]);

  useEffect(() => {
    if (!saveNotice) return;
    const timer = window.setTimeout(() => setSaveNotice(null), 5000);
    return () => window.clearTimeout(timer);
  }, [saveNotice]);

  const stageRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const ghostRef = useRef<HTMLDivElement>(null);
  const captionRef = useRef<HTMLDivElement>(null);
  const prevOffsetsRef = useRef<number[] | null>(null);
  const prevActiveIndexRef = useRef(0);
  const stepDirRef = useRef<1 | -1>(1);
  const ghostKeyRef = useRef(0);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const updateWidth = () => setStageWidth(stage.clientWidth || 1248);
    updateWidth();
    const ro = new ResizeObserver(updateWidth);
    ro.observe(stage);
    return () => ro.disconnect();
  }, []);

  const navigateTo = useCallback(
    (nextIdx: number, explicitDir?: 1 | -1) => {
      if (total <= 1) return;
      const normalized = (nextIdx + total) % total;
      if (normalized === activeIndex) return;
      setIsExpanded(false);

      const diff = getCircularOffset(normalized, activeIndex, total);
      const dir: 1 | -1 = explicitDir ?? (diff >= 0 ? 1 : -1);
      stepDirRef.current = dir;

      // Si en algún momento solo hubiera 3 elementos, un clon fantasma anima la salida
      // por un lado mientras el elemento real entra por el lado opuesto.
      if (total === 3 && !prefersReducedMotion()) {
        const outgoingSlot: -1 | 1 = dir === 1 ? -1 : 1;
        const outgoingIdx = (activeIndex + outgoingSlot + total) % total;
        ghostKeyRef.current += 1;
        setExitingGhost({
          key: ghostKeyRef.current,
          memory: memories[outgoingIdx],
          index: outgoingIdx,
          fromSlot: outgoingSlot,
        });
      }

      setActiveIndex(normalized);
    },
    [activeIndex, memories, total],
  );

  // Animar el clon de salida cuando total === 3
  useEffect(() => {
    if (!exitingGhost || !ghostRef.current) return;
    const isCompact = stageWidth < 768;
    const sideDistance = isCompact
      ? stageWidth * 0.68
      : Math.min(stageWidth * 0.35, 430);
    const sideScale = isCompact ? 0.64 : 0.72;
    const startX = exitingGhost.fromSlot * sideDistance;
  const exitOffstageDistance = stageWidth * 0.72 + 420;
    const exitX = exitingGhost.fromSlot * exitOffstageDistance;

    gsap.fromTo(
      ghostRef.current,
      {
        xPercent: -50,
        yPercent: -50,
        x: startX,
        scale: sideScale,
        opacity: isCompact ? 0.35 : 0.94,
      },
      {
        x: exitX,
        scale: sideScale * 0.92,
        duration: 0.46,
        ease: 'power3.in',
        onComplete: () => {
          setExitingGhost((curr) =>
            curr?.key === exitingGhost.key ? null : curr,
          );
        },
      },
    );
  }, [exitingGhost, stageWidth]);

  const layoutCards = useCallback(
    (animate: boolean) => {
      if (total === 0) return;
      const reduced = prefersReducedMotion() || !animate;
      const isCompact = stageWidth < 768;
      const sideDistance = isCompact
        ? stageWidth * 0.68
        : Math.min(stageWidth * 0.35, 430);
      const sideScale = isCompact ? 0.64 : 0.72;
      const sideOpacity = isCompact ? 0.35 : 0.94;
      const offstageDistance = sideDistance * 1.82;

      const prevOffsets = prevOffsetsRef.current;
      const nextOffsets: number[] = [];

      memories.forEach((_, idx) => {
        const el = cardRefs.current[idx];
        const offset = getCircularOffset(idx, activeIndex, total);
        nextOffsets[idx] = offset;
        if (!el) return;

        const isCenter = offset === 0;
        const isSide = Math.abs(offset) === 1;
        const isNowVisible = isCenter || isSide;

        const prevOffset = prevOffsets ? prevOffsets[idx] : offset;
        const wasVisible = prevOffsets !== null && Math.abs(prevOffset) <= 1;

        const targetX = isCenter
          ? 0
          : isSide
            ? offset * sideDistance
            : Math.sign(offset || -stepDirRef.current) * offstageDistance;
        const targetY = isCenter && isExpanded ? (isCompact ? -24 : -28) : 0;
        const targetScale = isCenter
          ? isExpanded
            ? isCompact
              ? 1.18
              : 1.3
            : 1
          : isSide
            ? sideScale
            : 0.5;
        const targetOpacity = isCenter ? 1 : isSide ? sideOpacity : 0;
        const targetZ = isCenter ? (isExpanded ? 50 : 20) : isSide ? 10 : 4;

        if (reduced) {
          gsap.set(el, {
            xPercent: -50,
            yPercent: -50,
            x: targetX,
            y: targetY,
            scale: targetScale,
            opacity: targetOpacity,
            zIndex: targetZ,
          });
          return;
        }

        // Caso especial con 3 ítems: el que da la vuelta entra desde el extremo opuesto
        // (su salida ya la anima exitingGhost)
        if (total === 3 && wasVisible && Math.abs(offset - prevOffset) > 1) {
          const enterX = Math.sign(offset) * offstageDistance;
          gsap.set(el, {
            xPercent: -50,
            yPercent: -50,
            x: enterX,
            scale: 0.5,
            opacity: 0,
            zIndex: 6,
          });
          gsap.to(el, {
            x: targetX,
            scale: targetScale,
            opacity: targetOpacity,
            zIndex: targetZ,
            duration: 0.68,
            ease: 'power3.out',
            overwrite: 'auto',
          });
          return;
        }

        // 1. Entrada real desde fuera del escenario hacia un lateral (suave con ease-out)
        if (!wasVisible && isNowVisible) {
          const enterX = Math.sign(offset) * offstageDistance;
          gsap.set(el, {
            xPercent: -50,
            yPercent: -50,
            x: enterX,
            y: 0,
            scale: 0.5,
            opacity: 0,
            zIndex: 6,
          });
          gsap.to(el, {
            x: targetX,
            y: targetY,
            scale: targetScale,
            opacity: targetOpacity,
            zIndex: targetZ,
            duration: 0.78,
            ease: 'power3.out',
            overwrite: 'auto',
          });
          return;
        }

        // 2. Salida real con barrido rápido visible hacia su respectivo borde (ease-in)
        if (wasVisible && !isNowVisible) {
          const exitSign = Math.sign(prevOffset) || -stepDirRef.current;
          const exitX = exitSign * (stageWidth * 0.72 + 420);
          gsap.to(el, {
            xPercent: -50,
            yPercent: -50,
            x: exitX,
            y: 0,
            scale: sideScale * 0.92,
            zIndex: 5,
            duration: 0.46,
            ease: 'power3.in',
            overwrite: 'auto',
            onComplete: () => {
              gsap.set(el, { opacity: 0, zIndex: 1 });
            },
          });
          return;
        }

        // 3. Traslación y crecimiento/decrecimiento suave entre posiciones visibles (-1 ↔ 0 ↔ +1)
        if (isNowVisible) {
          gsap.to(el, {
            xPercent: -50,
            yPercent: -50,
            x: targetX,
            y: targetY,
            scale: targetScale,
            opacity: targetOpacity,
            zIndex: targetZ,
            duration: 0.76,
            ease: 'power3.inOut',
            overwrite: 'auto',
          });
          return;
        }

        // 4. Elementos ocultos lejanos permanecen estacionados fuera de vista
        gsap.set(el, {
          xPercent: -50,
          yPercent: -50,
          x: targetX,
          y: 0,
          scale: 0.5,
          opacity: 0,
          zIndex: 1,
        });
      });

      prevOffsetsRef.current = nextOffsets;
    },
    [activeIndex, isExpanded, memories, stageWidth, total],
  );

  useEffect(() => {
    const indexChanged = prevActiveIndexRef.current !== activeIndex;
    prevActiveIndexRef.current = activeIndex;
    layoutCards(indexChanged);
  }, [activeIndex, stageWidth, layoutCards]);

  useEffect(() => {
    layoutCards(true);
    onExpandedChange?.(isExpanded);
  }, [isExpanded, layoutCards, onExpandedChange]);

  useEffect(() => {
    return () => {
      onExpandedChange?.(false);
    };
  }, [onExpandedChange]);

  const isFirstCaptionRef = useRef(true);
  useEffect(() => {
    if (isFirstCaptionRef.current) {
      isFirstCaptionRef.current = false;
      return;
    }
    if (prefersReducedMotion() || !captionRef.current) return;
    gsap.fromTo(
      captionRef.current,
      { opacity: 0, x: stepDirRef.current * 18 },
      {
        opacity: 1,
        x: 0,
        duration: 0.48,
        ease: 'power2.out',
        overwrite: 'auto',
      },
    );
  }, [activeIndex]);

  const goPrev = useCallback(() => {
    navigateTo(activeIndex - 1, -1);
  }, [activeIndex, navigateTo]);

  const goNext = useCallback(() => {
    navigateTo(activeIndex + 1, 1);
  }, [activeIndex, navigateTo]);

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (isModalOpen) return;
    if (event.key === 'Escape' && isExpanded) {
      event.preventDefault();
      setIsExpanded(false);
      return;
    }
    const target = event.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
      return;
    }
    if (total <= 1) return;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      goPrev();
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      goNext();
    }
  };

  const handleMemoryCreated = useCallback(
    (memory: GalleryMemory, source: 'blob' | 'local') => {
      const nextIndex = siteContent.gallery.memories.length + uploadedMemories.length;
      prevOffsetsRef.current = null;
      setUploadedMemories((prev) => [...prev, memory]);
      setActiveIndex(nextIndex);
      setEditingMemory(null);
      setIsModalOpen(false);
      setSaveNotice(
        source === 'local'
          ? 'Recuerdo agregado en este navegador (modo local sin /api/memories).'
          : 'Recuerdo guardado en la galería.',
      );
    },
    [uploadedMemories.length],
  );

  const handleMemoryUpdated = useCallback(
    (memory: GalleryMemory, source: 'blob' | 'local') => {
      setUploadedMemories((prev) =>
        prev.map((item) => (item.id === memory.id ? memory : item)),
      );
      setEditingMemory(null);
      setIsModalOpen(false);
      setSaveNotice(
        source === 'local'
          ? 'Cambios guardados en este navegador (modo local).'
          : 'Cambios guardados en la galería.',
      );
    },
    [],
  );

  const handleMemoryDeleted = useCallback(
    (id: string, source: 'blob' | 'local') => {
      prevOffsetsRef.current = null;
      setIsExpanded(false);
      setUploadedMemories((prev) => {
        const nextUploaded = prev.filter((item) => item.id !== id);
        const nextTotal = siteContent.gallery.memories.length + nextUploaded.length;
        setActiveIndex((curr) => Math.max(0, Math.min(curr, nextTotal - 1)));
        return nextUploaded;
      });
      setEditingMemory(null);
      setIsModalOpen(false);
      setSaveNotice(
        source === 'local'
          ? 'Recuerdo eliminado de este navegador (modo local).'
          : 'Recuerdo eliminado de la galería.',
      );
    },
    [],
  );

  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    const touch = event.touches[0];
    if (!touch) return;
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    const touch = event.changedTouches[0];
    touchStartRef.current = null;
    if (!start || !touch) return;

    if (total <= 1) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      if (dx < 0) goNext();
      else goPrev();
    }
  };

  const activeMemory = memories[activeIndex] ?? memories[0];

  return (
    <section
      role="region"
      aria-roledescription="carrusel"
      aria-label="Galería de recuerdos"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className="bg-gallery-studio relative flex w-full flex-col items-center overflow-x-clip pt-10 pb-28 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-[#33291F] sm:pt-12 sm:pb-32"
    >
      {/* Blur ligero sobre el resto de la sección al expandir un marco */}
      <div
        aria-hidden="true"
        onClick={() => setIsExpanded(false)}
        className={`absolute inset-0 z-30 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isExpanded
            ? 'pointer-events-auto bg-[#8f8f8f]/18 opacity-100 backdrop-blur-[7px]'
            : 'pointer-events-none opacity-0'
        }`}
      />

      {/* Botón X para salir de la vista ampliada */}
      <button
        type="button"
        onClick={() => setIsExpanded(false)}
        aria-label="Cerrar vista ampliada"
        className={`absolute top-5 right-5 z-50 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#1A1714]/25 bg-white/75 text-[#1A1714] shadow-[0_8px_24px_rgba(0,0,0,0.14)] backdrop-blur-sm transition-all duration-400 hover:bg-white sm:top-7 sm:right-7 ${
          isExpanded
            ? 'pointer-events-auto scale-100 opacity-100'
            : 'pointer-events-none scale-90 opacity-0'
        }`}
      >
        <X className="h-4 w-4" />
      </button>

      {/* Título superior: sale hacia arriba al expandir y regresa al encoger */}
      <h2
        className={`relative z-10 mb-2 text-center font-script text-[48px] leading-none font-normal text-[#1A1714] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:mb-4 sm:text-[60px] ${
          isExpanded
            ? 'pointer-events-none -translate-y-12 opacity-0'
            : 'translate-y-0 opacity-100'
        }`}
      >
        {siteContent.gallery.heading}
      </h2>

      {/* Bloque focal encuadrado por Lenis: Foto activa + Leyenda con espaciado vertical simétrico */}
      <div
        data-snap="center"
        className="flex w-full flex-col items-center justify-center gap-0 py-0"
      >
        {total === 0 ? (
          <div className="flex w-full max-w-[420px] flex-col items-center justify-center gap-4 px-6 py-14 text-center">
            <div className="flex h-[240px] w-[190px] flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-[#1A1714]/25 bg-white/40 px-4 text-[#1A1714]/65 sm:h-[280px] sm:w-[220px]">
              <ImagePlus className="h-7 w-7 opacity-60" />
              <span className="font-literary text-[15px] leading-snug">
                Aún no hay recuerdos
              </span>
            </div>
            <div className="space-y-1">
              <h3 className="font-titling text-[18px] leading-[26px] font-normal text-[#1A1714] sm:text-[22px] sm:leading-[29px]">
                Tu galería está lista
              </h3>
              <p className="font-literary text-[17px] leading-[23px] text-[#1A1714]/80 sm:text-[20px] sm:leading-[25px]">
                Agrega la primera fotografía para estrenarla.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingMemory(null);
                setIsModalOpen(true);
              }}
              className="mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#1A1714] bg-[#1A1714] px-5 py-2 font-titling text-xs text-[#FFF9E8] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A1714]"
            >
              <Plus className="h-3.5 w-3.5" />
              Agregar recuerdo
            </button>

            {saveNotice && (
              <p
                role="status"
                className="rounded-full border border-[#1A1714]/20 bg-white/70 px-4 py-1 text-center font-literary text-[14px] text-[#1A1714]"
              >
                {saveNotice}
              </p>
            )}
          </div>
        ) : (
          <>
        {/* Pista del carrusel con padding superior e inferior iguales y margen mínimo seguro */}
        <div
          ref={stageRef}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="relative mx-auto h-[calc(min(50svh,420px)+3.5rem)] min-h-[336px] w-full max-w-[1320px] touch-pan-y sm:h-[calc(min(50svh,420px)+4.5rem)]"
        >
          {exitingGhost && (
            <div
              key={exitingGhost.key}
              ref={ghostRef}
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-1/2 z-[5] origin-center will-change-transform"
            >
              <FramedMemoryArtwork
                memory={exitingGhost.memory}
                index={exitingGhost.index}
              />
            </div>
          )}

          {memories.map((memory, idx) => {
            const offset = getCircularOffset(idx, activeIndex, total);
            const isCenter = offset === 0;
            const isSide = Math.abs(offset) === 1;

            return (
              <button
                key={memory.id}
                ref={(el) => {
                  cardRefs.current[idx] = el;
                }}
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  if (isCenter) {
                    setIsExpanded((curr) => !curr);
                  } else if (isSide && !isExpanded) {
                    navigateTo(idx, offset > 0 ? 1 : -1);
                  }
                }}
                tabIndex={isSide || isCenter ? 0 : -1}
                aria-hidden={!isCenter && !isSide}
                aria-current={isCenter ? 'true' : undefined}
                aria-label={
                  isCenter
                    ? isExpanded
                      ? `Cerrar vista ampliada: ${memory.title}`
                      : `Ampliar recuerdo: ${memory.title}`
                    : `Ver recuerdo: ${memory.title}`
                }
                className={`absolute top-1/2 left-1/2 origin-center will-change-transform focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-[#33291F] ${
                  isCenter
                    ? isExpanded
                      ? 'cursor-zoom-out'
                      : 'cursor-zoom-in'
                    : isSide
                      ? 'cursor-pointer'
                      : 'pointer-events-none'
                }`}
              >
                <div
                  className={`transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    !isExpanded && (isCenter || isSide)
                      ? 'hover:scale-[1.045]'
                      : ''
                  }`}
                >
                  <FramedMemoryArtwork memory={memory} index={idx} />
                </div>
              </button>
            );
          })}
        </div>

        {/* Controles móviles + Leyenda de la foto activa (con respiro inferior sobre el reproductor) */}
        <div className="flex w-full max-w-[824px] flex-col items-center gap-3 px-6 pb-4">
          {total > 1 && (
            <div className="flex items-center gap-5 md:hidden">
              <button
                type="button"
                onClick={goPrev}
                aria-label="Foto anterior"
                className="cursor-pointer rounded-full border border-[#1A1714]/35 px-4 py-1.5 font-titling text-xs text-[#1A1714] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A1714]"
              >
                ← Anterior
              </button>
              <span
                className="font-mono text-xs text-[#1A1714]/70"
                aria-live="polite"
              >
                {String(activeIndex + 1).padStart(2, '0')} /{' '}
                {String(total).padStart(2, '0')}
              </span>
              <button
                type="button"
                onClick={goNext}
                aria-label="Foto siguiente"
                className="cursor-pointer rounded-full border border-[#1A1714]/35 px-4 py-1.5 font-titling text-xs text-[#1A1714] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A1714]"
              >
                Siguiente →
              </button>
            </div>
          )}

          {activeMemory && (
            <div
              ref={captionRef}
              onClick={(event) => event.stopPropagation()}
              className={`relative z-50 space-y-1.5 text-center transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isExpanded ? 'translate-y-8 sm:translate-y-12' : 'translate-y-0'
              }`}
              aria-live="polite"
            >
              <h3 className="font-titling text-[18px] leading-[26px] font-normal text-[#1A1714] sm:text-[22px] sm:leading-[29px]">
                {activeMemory.title}
              </h3>
              <p className="font-literary text-[17px] leading-[23px] text-[#1A1714] sm:text-[20px] sm:leading-[25px]">
                {activeMemory.description}
              </p>
            </div>
          )}

          <div
            onClick={(event) => event.stopPropagation()}
            className={`relative z-50 mt-2 flex flex-wrap items-center justify-center gap-2.5 transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              isExpanded ? 'translate-y-8 sm:translate-y-12' : 'translate-y-0'
            }`}
          >
            {!isExpanded ? (
              <button
                type="button"
                onClick={() => {
                  setEditingMemory(null);
                  setIsModalOpen(true);
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#1A1714] bg-[#1A1714] px-4 py-1.5 font-titling text-xs text-[#FFF9E8] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A1714]"
              >
                <Plus className="h-3.5 w-3.5" />
                Agregar recuerdo
              </button>
            ) : (
              activeMemory &&
              activeIndex >= siteContent.gallery.memories.length && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingMemory(activeMemory);
                    setIsModalOpen(true);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#1A1714] bg-[#1A1714] px-4 py-1.5 font-titling text-xs text-[#FFF9E8] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A1714]"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Editar
                </button>
              )
            )}
          </div>

          {saveNotice && (
            <p
              role="status"
              className="rounded-full border border-[#1A1714]/20 bg-white/70 px-4 py-1 text-center font-literary text-[14px] text-[#1A1714]"
            >
              {saveNotice}
            </p>
          )}
        </div>
          </>
        )}
      </div>

      <AddMemoryModal
        isOpen={isModalOpen}
        editingMemory={editingMemory}
        onClose={() => {
          setEditingMemory(null);
          setIsModalOpen(false);
        }}
        onCreated={handleMemoryCreated}
        onUpdated={handleMemoryUpdated}
        onDeleted={handleMemoryDeleted}
      />
    </section>
  );
}
