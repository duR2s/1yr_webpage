export interface ConvertImageToWebpOptions {
  maxDimension?: number;
  quality?: number;
}

export interface ConvertedWebpResult {
  blob: Blob;
  file: File;
  previewUrl: string;
  width: number;
  height: number;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('No se pudo leer la imagen seleccionada.'));
    img.src = src;
  });
}

function getBaseFilename(filename: string): string {
  const withoutExt = filename.replace(/\.[^.]+$/, '').trim();
  const sanitized = withoutExt.replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-+|-+$/g, '');
  return sanitized || 'recuerdo';
}

export async function convertImageToWebp(
  file: File,
  options: ConvertImageToWebpOptions = {},
): Promise<ConvertedWebpResult> {
  const maxDimension = options.maxDimension ?? 1280;
  const quality = options.quality ?? 0.84;

  const tempUrl = URL.createObjectURL(file);
  try {
    const img = await loadImage(tempUrl);
    const naturalWidth = img.naturalWidth || img.width;
    const naturalHeight = img.naturalHeight || img.height;

    if (!naturalWidth || !naturalHeight) {
      throw new Error('La imagen no tiene dimensiones válidas.');
    }

    const scale = Math.min(1, maxDimension / Math.max(naturalWidth, naturalHeight));
    const width = Math.max(1, Math.round(naturalWidth * scale));
    const height = Math.max(1, Math.round(naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('No se pudo preparar el lienzo de conversión.');
    }

    ctx.drawImage(img, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((result) => resolve(result), 'image/webp', quality);
    });

    if (!blob) {
      throw new Error('Tu navegador no pudo convertir la imagen a WebP.');
    }

    const webpFile = new File([blob], `${getBaseFilename(file.name)}.webp`, {
      type: 'image/webp',
    });
    const previewUrl = URL.createObjectURL(blob);

    return {
      blob,
      file: webpFile,
      previewUrl,
      width,
      height,
    };
  } finally {
    URL.revokeObjectURL(tempUrl);
  }
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('No se pudo serializar la imagen local.'));
      }
    };
    reader.onerror = () => reject(new Error('No se pudo leer la imagen local.'));
    reader.readAsDataURL(blob);
  });
}
