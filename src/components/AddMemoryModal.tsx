import {
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type PointerEvent,
} from 'react';
import { ImagePlus, Loader2, RotateCcw, Trash2, X } from 'lucide-react';
import type {
  GalleryFrameVariant,
  GalleryMemory,
  GalleryPhotoTransform,
} from '@/data/content';
import {
  blobToDataUrl,
  convertImageToWebp,
  type ConvertedWebpResult,
} from '@/lib/imageToWebp';
import {
  FramedMemoryArtwork,
  GALLERY_FRAME_OPTIONS,
} from '@/components/GalleryFrameArtwork';
import { getCachedPasscode, setCachedPasscode } from '@/lib/galleryAuth';

export const LOCAL_MEMORIES_STORAGE_KEY = 'gallery_local_memories_v1';

const DEFAULT_PLACEHOLDER_TONE =
  'linear-gradient(155deg, #2b2620 0%, #4a3f33 100%)';

const DEFAULT_TRANSFORM: GalleryPhotoTransform = { x: 0, y: 0, scale: 1 };

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function formatKb(bytes: number): string {
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export interface AddMemoryModalProps {
  isOpen: boolean;
  editingMemory?: GalleryMemory | null;
  onClose: () => void;
  onCreated: (memory: GalleryMemory, source: 'blob' | 'local') => void;
  onUpdated?: (memory: GalleryMemory, source: 'blob' | 'local') => void;
  onDeleted?: (id: string, source: 'blob' | 'local') => void;
}

function readLocalList(): GalleryMemory[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_MEMORIES_STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as GalleryMemory[]) : [];
  } catch {
    return [];
  }
}

function writeLocalList(list: GalleryMemory[]): void {
  try {
    window.localStorage.setItem(LOCAL_MEMORIES_STORAGE_KEY, JSON.stringify(list));
  } catch {
    throw new Error('No se pudo guardar localmente en este navegador (espacio lleno).');
  }
}

function saveLocalMemory(memory: GalleryMemory): void {
  writeLocalList([...readLocalList(), memory]);
}

function updateLocalMemory(memory: GalleryMemory): void {
  writeLocalList(readLocalList().map((item) => (item.id === memory.id ? memory : item)));
}

function deleteLocalMemory(id: string): void {
  writeLocalList(readLocalList().filter((item) => item.id !== id));
}

export function AddMemoryModal({
  isOpen,
  editingMemory = null,
  onClose,
  onCreated,
  onUpdated,
  onDeleted,
}: AddMemoryModalProps) {
  const isEditing = Boolean(editingMemory);
  const titleId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef<string | null>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    width: number;
    height: number;
  } | null>(null);

  const [converted, setConverted] = useState<ConvertedWebpResult | null>(null);
  const [frame, setFrame] = useState<GalleryFrameVariant>('black-rect');
  const [photoTransform, setPhotoTransform] =
    useState<GalleryPhotoTransform>(DEFAULT_TRANSFORM);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [passcode, setPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const [isConverting, setIsConverting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const revokePreview = () => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, isSubmitting, onClose]);

  useEffect(() => {
    return () => {
      revokePreview();
    };
  }, []);

  useEffect(() => {
    if (!isOpen) {
      setError(null);
      setNotice(null);
      setConfirmDelete(false);
      return;
    }
    revokePreview();
    setConverted(null);
    setConfirmDelete(false);
    setError(null);
    setNotice(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    if (editingMemory) {
      setFrame(editingMemory.frame);
      setTitle(editingMemory.title);
      setDescription(editingMemory.description);
      setPhotoTransform(editingMemory.transform ?? DEFAULT_TRANSFORM);
    } else {
      setFrame('black-rect');
      setTitle('');
      setDescription('');
      setPhotoTransform(DEFAULT_TRANSFORM);
    }
  }, [isOpen, editingMemory]);

  if (!isOpen) return null;

  const resetForm = () => {
    revokePreview();
    setConverted(null);
    setFrame('black-rect');
    setPhotoTransform(DEFAULT_TRANSFORM);
    setTitle('');
    setDescription('');
    setPasscode('');
    setShowPasscode(false);
    setConfirmDelete(false);
    setError(null);
    setNotice(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const activeImageUrl = converted?.previewUrl ?? editingMemory?.image;

  const handlePreviewPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!activeImageUrl) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: photoTransform.x,
      originY: photoTransform.y,
      width: rect.width,
      height: rect.height,
    };
  };

  const handlePreviewPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dxPct = ((event.clientX - drag.startX) / drag.width) * 100;
    const dyPct = ((event.clientY - drag.startY) / drag.height) * 100;
    setPhotoTransform((prev) => ({
      ...prev,
      x: Math.round(clamp(drag.originX + dxPct, -45, 45) * 10) / 10,
      y: Math.round(clamp(drag.originY + dyPct, -45, 45) * 10) / 10,
    }));
  };

  const handlePreviewPointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.pointerId === event.pointerId) {
      dragRef.current = null;
    }
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setError(null);
    setNotice(null);

    if (!file.type.startsWith('image/')) {
      setError('Selecciona un archivo de imagen válido.');
      return;
    }

    setIsConverting(true);
    try {
      const result = await convertImageToWebp(file, {
        maxDimension: 1280,
        quality: 0.84,
      });
      revokePreview();
      previewUrlRef.current = result.previewUrl;
      setConverted(result);
      setPhotoTransform(DEFAULT_TRANSFORM);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo convertir la imagen a WebP.',
      );
    } finally {
      setIsConverting(false);
    }
  };

  const handleLocalFallback = async (
    webpResult: ConvertedWebpResult,
    cleanTitle: string,
    cleanDescription: string,
  ) => {
    const dataUrl = await blobToDataUrl(webpResult.blob);
    const localMemory: GalleryMemory = {
      id: `local-${Date.now()}`,
      title: cleanTitle,
      description: cleanDescription,
      image: dataUrl,
      frame,
      placeholderTone: DEFAULT_PLACEHOLDER_TONE,
      transform: photoTransform,
    };
    saveLocalMemory(localMemory);
    setNotice(
      'Endpoint /api/memories no disponible en modo local: se guardó en este navegador (localStorage).',
    );
    resetForm();
    onCreated(localMemory, 'local');
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setNotice(null);

    const cleanTitle = title.trim();
    const cleanDescription = description.trim();

    if (!isEditing && !converted) {
      setError('Primero elige una imagen.');
      return;
    }
    if (!cleanTitle) {
      setError('Escribe un título para el recuerdo.');
      return;
    }
    if (!cleanDescription) {
      setError('Escribe una pequeña descripción.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingMemory) {
        const isLocal = editingMemory.id.startsWith('local-');
        if (isLocal) {
          const nextImage = converted
            ? await blobToDataUrl(converted.blob)
            : editingMemory.image;
          const updatedLocal: GalleryMemory = {
            ...editingMemory,
            title: cleanTitle,
            description: cleanDescription,
            frame,
            image: nextImage,
            transform: photoTransform,
          };
          updateLocalMemory(updatedLocal);
          resetForm();
          onUpdated?.(updatedLocal, 'local');
          return;
        }

        const effectivePasscode = passcode.trim() || getCachedPasscode();
        let response: Response;
        if (converted) {
          const formData = new FormData();
          formData.append('id', editingMemory.id);
          formData.append('file', converted.file);
          formData.append('title', cleanTitle);
          formData.append('description', cleanDescription);
          formData.append('frame', frame);
          formData.append('transform', JSON.stringify(photoTransform));
          if (effectivePasscode) {
            formData.append('passcode', effectivePasscode);
          }
          response = await fetch('/api/memories', {
            method: 'PATCH',
            headers: effectivePasscode
              ? { 'x-gallery-passcode': effectivePasscode }
              : undefined,
            body: formData,
          });
        } else {
          response = await fetch('/api/memories', {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              ...(effectivePasscode
                ? { 'x-gallery-passcode': effectivePasscode }
                : {}),
            },
            body: JSON.stringify({
              id: editingMemory.id,
              title: cleanTitle,
              description: cleanDescription,
              frame,
              transform: photoTransform,
              ...(effectivePasscode ? { passcode: effectivePasscode } : {}),
            }),
          });
        }

        const contentType = response.headers.get('content-type') ?? '';
        if (response.status === 404 || !contentType.includes('application/json')) {
          const nextImage = converted
            ? await blobToDataUrl(converted.blob)
            : editingMemory.image;
          const updatedLocal: GalleryMemory = {
            ...editingMemory,
            title: cleanTitle,
            description: cleanDescription,
            frame,
            image: nextImage,
            transform: photoTransform,
          };
          updateLocalMemory(updatedLocal);
          resetForm();
          onUpdated?.(updatedLocal, 'local');
          return;
        }

        const payload = (await response.json()) as {
          memory?: GalleryMemory;
          error?: string;
          requiresPasscode?: boolean;
        };

        if (response.status === 401 && payload.requiresPasscode) {
          setShowPasscode(true);
          setError(payload.error || 'Ingresa la clave para editar recuerdos.');
          return;
        }

        if (!response.ok || !payload.memory) {
          setError(payload.error || 'No se pudo actualizar el recuerdo.');
          return;
        }

        if (passcode.trim()) {
          setCachedPasscode(effectivePasscode);
        }
        resetForm();
        onUpdated?.(payload.memory, 'blob');
        return;
      }

      if (!converted) {
        setError('Primero elige una imagen.');
        return;
      }

      const effectivePasscode = passcode.trim() || getCachedPasscode();
      const formData = new FormData();
      formData.append('file', converted.file);
      formData.append('title', cleanTitle);
      formData.append('description', cleanDescription);
      formData.append('frame', frame);
      formData.append('transform', JSON.stringify(photoTransform));
      if (effectivePasscode) {
        formData.append('passcode', effectivePasscode);
      }

      const response = await fetch('/api/memories', {
        method: 'POST',
        headers: effectivePasscode
          ? { 'x-gallery-passcode': effectivePasscode }
          : undefined,
        body: formData,
      });

      const contentType = response.headers.get('content-type') ?? '';
      const isJson = contentType.includes('application/json');

      if (response.status === 404 || !isJson) {
        await handleLocalFallback(converted, cleanTitle, cleanDescription);
        return;
      }

      const payload = (await response.json()) as {
        memory?: GalleryMemory;
        error?: string;
        requiresPasscode?: boolean;
      };

      if (response.status === 401 && payload.requiresPasscode) {
        setShowPasscode(true);
        setError(payload.error || 'Ingresa la clave para agregar recuerdos.');
        return;
      }

      if (!response.ok || !payload.memory) {
        setError(payload.error || 'No se pudo guardar el recuerdo.');
        return;
      }

      if (passcode.trim()) {
        setCachedPasscode(effectivePasscode);
      }
      const savedMemory = payload.memory;
      resetForm();
      onCreated(savedMemory, 'blob');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Ocurrió un error al subir el recuerdo.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!editingMemory) return;
    setError(null);
    setNotice(null);
    setIsDeleting(true);

    try {
      if (editingMemory.id.startsWith('local-')) {
        deleteLocalMemory(editingMemory.id);
        resetForm();
        onDeleted?.(editingMemory.id, 'local');
        return;
      }

      const effectivePasscode = passcode.trim() || getCachedPasscode();
      const response = await fetch('/api/memories', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          ...(effectivePasscode
            ? { 'x-gallery-passcode': effectivePasscode }
            : {}),
        },
        body: JSON.stringify({
          id: editingMemory.id,
          ...(effectivePasscode ? { passcode: effectivePasscode } : {}),
        }),
      });

      const contentType = response.headers.get('content-type') ?? '';
      if (response.status === 404 || !contentType.includes('application/json')) {
        deleteLocalMemory(editingMemory.id);
        resetForm();
        onDeleted?.(editingMemory.id, 'local');
        return;
      }

      const payload = (await response.json()) as {
        deletedId?: string;
        error?: string;
        requiresPasscode?: boolean;
      };

      if (response.status === 401 && payload.requiresPasscode) {
        setShowPasscode(true);
        setConfirmDelete(false);
        setError(payload.error || 'Ingresa la clave para borrar recuerdos.');
        return;
      }

      if (!response.ok) {
        setError(payload.error || 'No se pudo borrar el recuerdo.');
        return;
      }

      if (passcode.trim()) {
        setCachedPasscode(effectivePasscode);
      }
      resetForm();
      onDeleted?.(editingMemory.id, 'blob');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo borrar el recuerdo.',
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const previewMemory: GalleryMemory = {
    id: editingMemory?.id ?? 'preview',
    title: title.trim() || 'Tu recuerdo',
    description: description.trim() || 'Así se verá la leyenda debajo del marco.',
    image: activeImageUrl,
    frame,
    placeholderTone: editingMemory?.placeholderTone ?? DEFAULT_PLACEHOLDER_TONE,
    transform: activeImageUrl ? photoTransform : undefined,
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[#1A1714]/55 p-4 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={(event) => {
        if (event.target === event.currentTarget && !isSubmitting) {
          onClose();
        }
      }}
    >
      <div className="bg-gallery-studio relative max-h-[92svh] w-full max-w-[920px] overflow-y-auto rounded-[24px] border border-[#1A1714]/20 p-5 text-[#1A1714] shadow-[0_28px_80px_rgba(0,0,0,0.35)] sm:p-8">
        <button
          type="button"
          onClick={onClose}
          disabled={isSubmitting}
          aria-label="Cerrar"
          className="absolute top-4 right-4 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#1A1714]/25 bg-white/65 text-[#1A1714] transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          <X className="h-4 w-4" />
        </button>

        <h2
          id={titleId}
          className="mb-5 text-center font-script text-[42px] leading-none font-normal text-[#1A1714] sm:mb-7 sm:text-[52px]"
        >
          {isEditing ? 'Editar recuerdo' : 'Agregar recuerdo'}
        </h2>

        <div className="grid grid-cols-1 gap-7 md:grid-cols-2 md:items-start">
          {/* Columna izquierda: Vista previa en vivo */}
          <div className="flex flex-col items-center gap-4">
            <div
              onPointerDown={handlePreviewPointerDown}
              onPointerMove={handlePreviewPointerMove}
              onPointerUp={handlePreviewPointerEnd}
              onPointerCancel={handlePreviewPointerEnd}
              className={`flex min-h-[300px] w-full items-center justify-center sm:min-h-[360px] ${
                activeImageUrl ? 'cursor-grab touch-none select-none active:cursor-grabbing' : ''
              }`}
            >
              <FramedMemoryArtwork memory={previewMemory} index={0} size="preview" />
            </div>

            {activeImageUrl && (
              <>
                <p className="-mt-2 text-center font-literary text-[13px] text-[#1A1714]/70">
                  Arrastra la foto para desplazarla dentro del marco
                </p>

                <div className="flex w-full max-w-[300px] items-center gap-3 rounded-2xl border border-[#1A1714]/15 bg-white/55 px-3.5 py-2.5">
                  <label className="flex flex-1 items-center gap-2 font-mono text-[10px] text-[#1A1714]/80">
                    <span>Zoom</span>
                    <input
                      type="range"
                      min={1}
                      max={2.5}
                      step={0.02}
                      value={photoTransform.scale}
                      onChange={(event) =>
                        setPhotoTransform((prev) => ({
                          ...prev,
                          scale: Number(event.target.value),
                        }))
                      }
                      className="h-1 flex-1 cursor-pointer accent-[#1A1714]"
                    />
                    <span className="w-8 text-right">{photoTransform.scale.toFixed(1)}×</span>
                  </label>

                  <button
                    type="button"
                    onClick={() => setPhotoTransform(DEFAULT_TRANSFORM)}
                    className="inline-flex shrink-0 cursor-pointer items-center gap-1 font-titling text-[10px] text-[#1A1714]/80 hover:text-[#1A1714]"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Centrar
                  </button>
                </div>
              </>
            )}

            <div className="max-w-[340px] space-y-1 text-center">
              <h3 className="font-titling text-[17px] leading-[24px] font-normal text-[#1A1714] sm:text-[20px]">
                {previewMemory.title}
              </h3>
              <p className="font-literary text-[15px] leading-[21px] text-[#1A1714]/85 sm:text-[17px]">
                {previewMemory.description}
              </p>
            </div>

            {converted && (
              <span className="rounded-full border border-[#1A1714]/20 bg-white/65 px-3 py-1 font-mono text-[10px] tracking-[0.08em] text-[#1A1714]/80 uppercase">
                WEBP · {formatKb(converted.blob.size)} · {converted.width}×{converted.height}
              </span>
            )}
          </div>

          {/* Columna derecha: Formulario */}
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div>
              <span className="mb-1.5 block font-titling text-[11px] tracking-[0.14em] text-[#1A1714]/80 uppercase">
                Fotografía
              </span>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="sr-only"
                id="memory-file-input"
              />
              <label
                htmlFor="memory-file-input"
                className="flex cursor-pointer items-center justify-center gap-2.5 rounded-2xl border border-dashed border-[#1A1714]/35 bg-white/55 px-4 py-3.5 text-center font-literary text-[16px] text-[#1A1714] transition-colors hover:bg-white/80"
              >
                {isConverting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Convirtiendo a WebP...
                  </>
                ) : (
                  <>
                    <ImagePlus className="h-4 w-4" />
                    {converted ? 'Cambiar fotografía' : 'Elegir fotografía'}
                  </>
                )}
              </label>
            </div>

            <div>
              <span className="mb-2 block font-titling text-[11px] tracking-[0.14em] text-[#1A1714]/80 uppercase">
                Marco
              </span>
              <div className="flex snap-x snap-mandatory gap-2.5 overflow-x-auto pb-2">
                {GALLERY_FRAME_OPTIONS.map((option) => {
                  const isSelected = frame === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setFrame(option.value)}
                      className={`flex min-w-[104px] shrink-0 snap-start cursor-pointer flex-col items-center gap-1.5 rounded-2xl border p-2 transition-all ${
                        isSelected
                          ? 'border-[#1A1714] bg-white/85 shadow-[0_6px_18px_rgba(26,23,20,0.14)]'
                          : 'border-[#1A1714]/15 bg-white/40 hover:bg-white/65'
                      }`}
                    >
                      <FramedMemoryArtwork
                        memory={{
                          id: option.value,
                          title: option.label,
                          description: '',
                          image: converted?.previewUrl,
                          frame: option.value,
                          placeholderTone: DEFAULT_PLACEHOLDER_TONE,
                          transform: converted ? photoTransform : undefined,
                        }}
                        index={0}
                        size="thumb"
                      />
                      <span className="font-titling text-[10px] leading-tight text-[#1A1714]">
                        {option.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="memory-title-input"
                className="mb-1 block font-titling text-[11px] tracking-[0.14em] text-[#1A1714]/80 uppercase"
              >
                Título
              </label>
              <input
                id="memory-title-input"
                type="text"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                maxLength={120}
                required
                placeholder="Escribe el título del recuerdo"
                className="w-full rounded-xl border border-[#1A1714]/25 bg-white/75 px-3.5 py-2.5 font-literary text-[17px] text-[#1A1714] placeholder:text-[#1A1714]/40 focus:border-[#1A1714] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="memory-desc-input"
                className="mb-1 block font-titling text-[11px] tracking-[0.14em] text-[#1A1714]/80 uppercase"
              >
                Texto
              </label>
              <textarea
                id="memory-desc-input"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                maxLength={320}
                rows={3}
                required
                placeholder="Escribe la descripción o historia de este momento"
                className="w-full resize-none rounded-xl border border-[#1A1714]/25 bg-white/75 px-3.5 py-2.5 font-literary text-[16px] leading-[1.45] text-[#1A1714] placeholder:text-[#1A1714]/40 focus:border-[#1A1714] focus:outline-none"
              />
            </div>

            {showPasscode && (
              <div>
                <label
                  htmlFor="memory-passcode-input"
                  className="mb-1 block font-titling text-[11px] tracking-[0.14em] text-[#1A1714]/80 uppercase"
                >
                  Clave de edición
                </label>
                <input
                  id="memory-passcode-input"
                  type="password"
                  value={passcode}
                  onChange={(event) => setPasscode(event.target.value)}
                  placeholder="Escribe la clave para publicar"
                  className="w-full rounded-xl border border-[#1A1714]/25 bg-white/75 px-3.5 py-2.5 font-literary text-[16px] text-[#1A1714] placeholder:text-[#1A1714]/40 focus:border-[#1A1714] focus:outline-none"
                />
              </div>
            )}

            {error && (
              <p
                role="alert"
                className="rounded-xl border border-[#8A2C1D]/30 bg-[#8A2C1D]/10 px-3 py-2 font-literary text-[14px] text-[#6B1F13]"
              >
                {error}
              </p>
            )}

            {notice && (
              <p className="rounded-xl border border-[#1A1714]/20 bg-white/65 px-3 py-2 font-literary text-[14px] text-[#1A1714]">
                {notice}
              </p>
            )}

            <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
              {isEditing ? (
                confirmDelete ? (
                  <div className="flex items-center gap-2">
                    <span className="font-literary text-[14px] text-[#6B1F13]">
                      ¿Borrar?
                    </span>
                    <button
                      type="button"
                      onClick={handleDelete}
                      disabled={isDeleting || isSubmitting}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#8A2C1D] px-3 py-1.5 font-titling text-[11px] text-[#FFF9E8] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-55"
                    >
                      {isDeleting && <Loader2 className="h-3 w-3 animate-spin" />}
                      Sí, borrar
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      disabled={isDeleting}
                      className="cursor-pointer rounded-full border border-[#1A1714]/25 px-3 py-1.5 font-titling text-[11px] text-[#1A1714]"
                    >
                      No
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    disabled={isSubmitting || isDeleting}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#8A2C1D]/35 px-3.5 py-2 font-titling text-xs text-[#8A2C1D] transition-colors hover:bg-[#8A2C1D]/10 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Borrar
                  </button>
                )
              ) : (
                <span />
              )}

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isSubmitting || isDeleting}
                  className="cursor-pointer rounded-full border border-[#1A1714]/30 px-4 py-2 font-titling text-xs text-[#1A1714] transition-colors hover:bg-white/60 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || isConverting || isDeleting}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#1A1714] px-5 py-2 font-titling text-xs text-[#FFF9E8] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-55"
                >
                  {isSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {isEditing ? 'Guardar cambios' : 'Guardar recuerdo'}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
