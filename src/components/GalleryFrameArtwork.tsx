import { useCallback, useEffect, useRef, useState } from 'react';
import { visualAssets } from '@/data/assets';
import type { GalleryFrameVariant, GalleryMemory } from '@/data/content';

export type GalleryFrameSize = 'carousel' | 'preview' | 'thumb';

export interface GalleryFrameOption {
  value: GalleryFrameVariant;
  label: string;
}

export const GALLERY_FRAME_OPTIONS: GalleryFrameOption[] = [
  { value: 'black-rect', label: 'Negro clásico' },
  { value: 'gold-oval', label: 'Dorado ovalado' },
  { value: 'gold-crest', label: 'Dorado coronado' },
  { value: 'gold-arch', label: 'Arco dorado' },
  { value: 'vintage-2', label: 'Marco 02' },
  { value: 'vintage-3', label: 'Marco 03' },
  { value: 'vintage-4', label: 'Marco 04' },
  { value: 'vintage-5', label: 'Marco 05' },
  { value: 'vintage-9', label: 'Mariposa vintage' },
  { value: 'vintage-10', label: 'Marco 10' },
  { value: 'vintage-11', label: 'Marco 11' },
  { value: 'vintage-12', label: 'Marco 12' },
  { value: 'vintage-13', label: 'Marco 13' },
  { value: 'vintage-14', label: 'Marco 14' },
];

export function getFrameConfig(
  variant: GalleryFrameVariant,
  size: GalleryFrameSize = 'carousel',
) {
  switch (variant) {
    case 'black-rect':
      return {
        frameSrc: visualAssets.frameCenterBlackRect,
        frameClass: 'object-contain',
        boxClass:
          size === 'carousel'
            ? 'h-[min(50svh,420px)] min-h-[280px] aspect-[400/640]'
            : size === 'preview'
              ? 'h-[270px] sm:h-[330px] aspect-[400/640]'
              : 'h-[76px] aspect-[400/640]',
        photoWrapperClass:
          'inset-x-[13%] inset-y-[8.75%] shadow-[0_18px_40px_rgba(0,0,0,0.25)]',
      };
    case 'gold-oval':
      return {
        frameSrc: visualAssets.frameLeftGoldOval,
        frameClass: 'object-fill drop-shadow-[0_16px_28px_rgba(0,0,0,0.24)]',
        boxClass:
          size === 'carousel'
            ? 'h-[min(46svh,395px)] min-h-[250px] aspect-[366/520]'
            : size === 'preview'
              ? 'h-[270px] sm:h-[330px] aspect-[366/520]'
              : 'h-[76px] aspect-[366/520]',
        photoWrapperClass:
          'left-[14.5%] top-[16.5%] h-[67%] w-[71%] rounded-[50%] shadow-inner',
      };
    case 'gold-crest':
      return {
        frameSrc: visualAssets.frameRightGoldCrest,
        frameClass: 'object-fill drop-shadow-[0_16px_28px_rgba(0,0,0,0.24)]',
        boxClass:
          size === 'carousel'
            ? 'h-[min(46svh,395px)] min-h-[250px] aspect-[366/520]'
            : size === 'preview'
              ? 'h-[270px] sm:h-[330px] aspect-[366/520]'
              : 'h-[76px] aspect-[366/520]',
        photoWrapperClass:
          'left-[21.5%] top-[22%] h-[59%] w-[57%] rounded-[50%] shadow-inner',
      };
    case 'gold-arch':
      return {
        frameSrc: visualAssets.frameGoldArch,
        frameClass: 'object-contain drop-shadow-[0_16px_28px_rgba(0,0,0,0.24)]',
        boxClass:
          size === 'carousel'
            ? 'h-[min(50svh,420px)] min-h-[280px] aspect-[692/1000]'
            : size === 'preview'
              ? 'h-[270px] sm:h-[330px] aspect-[692/1000]'
              : 'h-[76px] aspect-[692/1000]',
        photoWrapperClass:
          'left-[26%] top-[31%] h-[52%] w-[48.5%] rounded-t-[999px] shadow-inner',
      };
    case 'vintage-2':
      return {
        frameSrc: visualAssets.frameVintage2,
        frameClass: 'object-contain drop-shadow-[0_16px_28px_rgba(0,0,0,0.24)]',
        boxClass:
          size === 'carousel'
            ? 'h-[min(50svh,420px)] min-h-[280px] aspect-[563/664]'
            : size === 'preview'
              ? 'h-[270px] sm:h-[330px] aspect-[563/664]'
              : 'h-[76px] aspect-[563/664]',
        photoWrapperClass: 'left-[14%] top-[12%] h-[76%] w-[72%] shadow-inner',
      };
    case 'vintage-3':
      return {
        frameSrc: visualAssets.frameVintage3,
        frameClass: 'object-contain drop-shadow-[0_16px_28px_rgba(0,0,0,0.24)]',
        boxClass:
          size === 'carousel'
            ? 'h-[min(50svh,420px)] min-h-[280px] aspect-[779/954]'
            : size === 'preview'
              ? 'h-[270px] sm:h-[330px] aspect-[779/954]'
              : 'h-[76px] aspect-[779/954]',
        photoWrapperClass: 'left-[22%] top-[20.5%] h-[58.5%] w-[56%] shadow-inner',
      };
    case 'vintage-4':
      return {
        frameSrc: visualAssets.frameVintage4,
        frameClass: 'object-contain drop-shadow-[0_16px_28px_rgba(0,0,0,0.24)]',
        boxClass:
          size === 'carousel'
            ? 'h-[min(50svh,420px)] min-h-[280px] aspect-[647/969]'
            : size === 'preview'
              ? 'h-[270px] sm:h-[330px] aspect-[647/969]'
              : 'h-[76px] aspect-[647/969]',
        photoWrapperClass: 'left-[17%] top-[23.8%] h-[56%] w-[67%] shadow-inner',
      };
    case 'vintage-5':
      return {
        frameSrc: visualAssets.frameVintage5,
        frameClass: 'object-contain drop-shadow-[0_16px_28px_rgba(0,0,0,0.24)]',
        boxClass:
          size === 'carousel'
            ? 'h-[min(42svh,340px)] min-h-[220px] aspect-[476/360]'
            : size === 'preview'
              ? 'h-[220px] sm:h-[260px] aspect-[476/360]'
              : 'h-[76px] aspect-[476/360]',
        photoWrapperClass: 'left-[7%] top-[10.8%] h-[78.5%] w-[86.5%] shadow-inner',
      };
    case 'vintage-9':
      return {
        frameSrc: visualAssets.frameVintage9,
        frameClass: 'object-contain drop-shadow-[0_16px_28px_rgba(0,0,0,0.24)]',
        boxClass:
          size === 'carousel'
            ? 'h-[min(50svh,420px)] min-h-[280px] aspect-[981/1000]'
            : size === 'preview'
              ? 'h-[270px] sm:h-[330px] aspect-[981/1000]'
              : 'h-[76px] aspect-[981/1000]',
        photoWrapperClass: 'left-[19.5%] top-[19.8%] h-[60.8%] w-[61%] shadow-inner',
      };
    case 'vintage-10':
      return {
        frameSrc: visualAssets.frameVintage10,
        frameClass: 'object-contain drop-shadow-[0_16px_28px_rgba(0,0,0,0.24)]',
        boxClass:
          size === 'carousel'
            ? 'h-[min(46svh,380px)] min-h-[240px] aspect-[1000/844]'
            : size === 'preview'
              ? 'h-[240px] sm:h-[290px] aspect-[1000/844]'
              : 'h-[76px] aspect-[1000/844]',
        photoWrapperClass:
          'left-[13.5%] top-[15.2%] h-[69.8%] w-[73.2%] rounded-[50%] shadow-inner',
      };
    case 'vintage-11':
      return {
        frameSrc: visualAssets.frameVintage11,
        frameClass: 'object-contain drop-shadow-[0_16px_28px_rgba(0,0,0,0.24)]',
        boxClass:
          size === 'carousel'
            ? 'h-[min(50svh,420px)] min-h-[280px] aspect-[732/1000]'
            : size === 'preview'
              ? 'h-[270px] sm:h-[330px] aspect-[732/1000]'
              : 'h-[76px] aspect-[732/1000]',
        photoWrapperClass: 'left-[14.5%] top-[22.5%] h-[59.5%] w-[72%] shadow-inner',
      };
    case 'vintage-12':
      return {
        frameSrc: visualAssets.frameVintage12,
        frameClass: 'object-contain drop-shadow-[0_16px_28px_rgba(0,0,0,0.24)]',
        boxClass:
          size === 'carousel'
            ? 'h-[min(36svh,290px)] min-h-[190px] aspect-[809/472]'
            : size === 'preview'
              ? 'h-[190px] sm:h-[220px] aspect-[809/472]'
              : 'h-[76px] aspect-[809/472]',
        photoWrapperClass: 'left-[12.5%] top-[19.8%] h-[60%] w-[75.2%] shadow-inner',
      };
    case 'vintage-13':
      return {
        frameSrc: visualAssets.frameVintage13,
        frameClass: 'object-contain drop-shadow-[0_16px_28px_rgba(0,0,0,0.24)]',
        boxClass:
          size === 'carousel'
            ? 'h-[min(50svh,420px)] min-h-[280px] aspect-[620/751]'
            : size === 'preview'
              ? 'h-[270px] sm:h-[330px] aspect-[620/751]'
              : 'h-[76px] aspect-[620/751]',
        photoWrapperClass: 'left-[24%] top-[21.8%] h-[57.6%] w-[51.8%] shadow-inner',
      };
    case 'vintage-14':
      return {
        frameSrc: visualAssets.frameVintage14,
        frameClass: 'object-contain drop-shadow-[0_16px_28px_rgba(0,0,0,0.24)]',
        boxClass:
          size === 'carousel'
            ? 'h-[min(42svh,340px)] min-h-[210px] aspect-[631/425]'
            : size === 'preview'
              ? 'h-[220px] sm:h-[260px] aspect-[631/425]'
              : 'h-[76px] aspect-[631/425]',
        photoWrapperClass: 'left-[10.5%] top-[15.2%] h-[69.8%] w-[78.5%] shadow-inner',
      };
  }
}

export function FramedMemoryArtwork({
  memory,
  index,
  size = 'carousel',
}: {
  memory: GalleryMemory;
  index: number;
  size?: GalleryFrameSize;
}) {
  const config = getFrameConfig(memory.frame, size);
  const isThumb = size === 'thumb';
  const wrapperRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [fitMode, setFitMode] = useState<'width' | 'height'>('height');

  const syncFitMode = useCallback(() => {
    const img = imgRef.current;
    const wrapper = wrapperRef.current;
    if (!img || !wrapper || !img.naturalWidth || !img.naturalHeight) return;
    const wrapperW = wrapper.clientWidth;
    const wrapperH = wrapper.clientHeight;
    if (!wrapperW || !wrapperH) return;

    const imgRatio = img.naturalWidth / img.naturalHeight;
    const wrapperRatio = wrapperW / wrapperH;
    setFitMode(imgRatio > wrapperRatio ? 'height' : 'width');
  }, []);

  useEffect(() => {
    syncFitMode();
  }, [memory.frame, memory.image, size, syncFitMode]);

  const imageStyle = memory.transform
    ? {
        transform: `translate(${memory.transform.x}%, ${memory.transform.y}%) scale(${memory.transform.scale})`,
        transformOrigin: 'center',
      }
    : undefined;

  return (
    <div className={`relative ${config.boxClass}`}>
      <div
        ref={wrapperRef}
        className={`absolute flex items-center justify-center overflow-hidden ${config.photoWrapperClass}`}
      >
        {memory.image ? (
          <img
            ref={imgRef}
            src={memory.image}
            alt={memory.title}
            onLoad={syncFitMode}
            className={`shrink-0 max-h-none max-w-none select-none ${
              fitMode === 'height' ? 'h-full w-auto' : 'h-auto w-full'
            }`}
            style={imageStyle}
            loading={size === 'carousel' ? 'lazy' : 'eager'}
            draggable={false}
          />
        ) : (
          <div
            className={`flex h-full w-full flex-col items-center justify-center text-center text-[#FFF9E8]/85 ${
              isThumb ? 'p-1' : 'p-4'
            }`}
            style={{ background: memory.placeholderTone }}
          >
            {!isThumb && (
              <>
                <span className="font-mono text-[10px] tracking-[0.2em] uppercase opacity-70">
                  Foto {String(index + 1).padStart(2, '0')}
                </span>
                <span className="mt-2 font-literary text-sm leading-snug sm:text-base">
                  {memory.title}
                </span>
              </>
            )}
          </div>
        )}
      </div>

      {config.frameSrc ? (
        <img
          src={config.frameSrc}
          alt=""
          className={`pointer-events-none absolute inset-0 h-full w-full ${config.frameClass}`}
          loading={size === 'carousel' ? 'lazy' : 'eager'}
          draggable={false}
        />
      ) : (
        <div className="pointer-events-none absolute inset-x-[11%] inset-y-[7%] border-2 border-[#1A1714]" />
      )}
    </div>
  );
}
