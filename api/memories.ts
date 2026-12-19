import { del, list, put } from '@vercel/blob';

type FrameVariant =
  | 'black-rect'
  | 'gold-crest'
  | 'gold-oval'
  | 'gold-arch'
  | 'vintage-2'
  | 'vintage-3'
  | 'vintage-4'
  | 'vintage-5'
  | 'vintage-9'
  | 'vintage-10'
  | 'vintage-11'
  | 'vintage-12'
  | 'vintage-13'
  | 'vintage-14';

interface PhotoTransform {
  x: number;
  y: number;
  scale: number;
}

interface StoredMemory {
  id: string;
  title: string;
  description: string;
  image: string;
  frame: FrameVariant;
  placeholderTone: string;
  transform?: PhotoTransform;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function parseTransform(raw: FormDataEntryValue | null): PhotoTransform | undefined {
  if (typeof raw !== 'string' || !raw.trim()) return undefined;
  try {
    return normalizeTransform(JSON.parse(raw));
  } catch {
    return undefined;
  }
}

function normalizeTransform(raw: unknown): PhotoTransform | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const parsed = raw as Partial<PhotoTransform>;
  if (
    typeof parsed.x !== 'number' ||
    typeof parsed.y !== 'number' ||
    typeof parsed.scale !== 'number' ||
    !Number.isFinite(parsed.x) ||
    !Number.isFinite(parsed.y) ||
    !Number.isFinite(parsed.scale)
  ) {
    return undefined;
  }
  return {
    x: Math.round(clamp(parsed.x, -50, 50) * 100) / 100,
    y: Math.round(clamp(parsed.y, -50, 50) * 100) / 100,
    scale: Math.round(clamp(parsed.scale, 1, 2.5) * 100) / 100,
  };
}

function extractPasscode(request: Request, fallback?: unknown): string {
  const header = request.headers.get('x-gallery-passcode');
  if (header && header.trim()) return header.trim();
  return String(fallback ?? '').trim();
}

function checkPasscode(provided: string): Response | null {
  const requiredPasscode = process.env.GALLERY_PASSCODE ?? '2025-12-18';
  if (provided.trim() !== requiredPasscode) {
    return Response.json(
      { error: 'Clave incorrecta', requiresPasscode: true },
      { status: 401 },
    );
  }
  return null;
}

const INDEX_PATH = 'gallery/memories.json';
const ALLOWED_FRAMES = new Set<FrameVariant>([
  'black-rect',
  'gold-crest',
  'gold-oval',
  'gold-arch',
  'vintage-2',
  'vintage-3',
  'vintage-4',
  'vintage-5',
  'vintage-9',
  'vintage-10',
  'vintage-11',
  'vintage-12',
  'vintage-13',
  'vintage-14',
]);
const MAX_FILE_BYTES = 4 * 1024 * 1024;
const DEFAULT_PLACEHOLDER_TONE =
  'linear-gradient(155deg, #2b2620 0%, #4a3f33 100%)';

async function readMemoriesIndex(): Promise<StoredMemory[]> {
  const { blobs } = await list({ prefix: INDEX_PATH, limit: 10 });
  const indexBlob = blobs.find((blob) => blob.pathname === INDEX_PATH);
  if (!indexBlob) return [];

  const response = await fetch(indexBlob.url, { cache: 'no-store' });
  if (!response.ok) return [];

  const parsed: unknown = await response.json();
  return Array.isArray(parsed) ? (parsed as StoredMemory[]) : [];
}

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

export async function GET(request: Request): Promise<Response> {
  try {
    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      return Response.json(
        { error: 'Falta configurar BLOB_READ_WRITE_TOKEN en Vercel.' },
        { status: 500 },
      );
    }

    const authError = checkPasscode(extractPasscode(request));
    if (authError) return authError;

    const memories = await readMemoriesIndex();
    return Response.json(
      { memories },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (error) {
    return Response.json(
      { error: getErrorMessage(error, 'No se pudieron leer los recuerdos.') },
      { status: 500 },
    );
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      return Response.json(
        { error: 'Falta configurar BLOB_READ_WRITE_TOKEN en Vercel.' },
        { status: 500 },
      );
    }

    const formData = await request.formData();

    const authError = checkPasscode(extractPasscode(request, formData.get('passcode')));
    if (authError) return authError;

    const rawFile = formData.get('file');
    if (!(rawFile instanceof Blob)) {
      return Response.json(
        { error: 'Debes seleccionar una imagen.' },
        { status: 400 },
      );
    }

    if (rawFile.size === 0 || rawFile.size > MAX_FILE_BYTES) {
      return Response.json(
        { error: 'La imagen debe pesar entre 1 byte y 4 MB.' },
        { status: 400 },
      );
    }

    if (!rawFile.type || !rawFile.type.startsWith('image/')) {
      return Response.json(
        { error: 'El archivo debe ser una imagen válida.' },
        { status: 400 },
      );
    }

    const title = String(formData.get('title') ?? '').trim();
    if (title.length < 1 || title.length > 120) {
      return Response.json(
        { error: 'El título debe tener entre 1 y 120 caracteres.' },
        { status: 400 },
      );
    }

    const description = String(formData.get('description') ?? '').trim();
    if (description.length < 1 || description.length > 320) {
      return Response.json(
        { error: 'El texto debe tener entre 1 y 320 caracteres.' },
        { status: 400 },
      );
    }

    const frameValue = String(formData.get('frame') ?? '').trim() as FrameVariant;
    if (!ALLOWED_FRAMES.has(frameValue)) {
      return Response.json(
        { error: 'El marco seleccionado no es válido.' },
        { status: 400 },
      );
    }

    const transform = parseTransform(formData.get('transform'));

    const id = `mem-${crypto.randomUUID()}`;
    const uploaded = await put(`gallery/photos/${id}.webp`, rawFile, {
      access: 'public',
      contentType: 'image/webp',
      addRandomSuffix: false,
    });

    const newMemory: StoredMemory = {
      id,
      title,
      description,
      image: uploaded.url,
      frame: frameValue,
      placeholderTone: DEFAULT_PLACEHOLDER_TONE,
      ...(transform ? { transform } : {}),
    };

    const existing = await readMemoriesIndex();
    const updated = [...existing, newMemory];

    await put(INDEX_PATH, JSON.stringify(updated, null, 2), {
      access: 'public',
      contentType: 'application/json',
      addRandomSuffix: false,
      allowOverwrite: true,
    });

    return Response.json({ memory: newMemory }, { status: 201 });
  } catch (error) {
    return Response.json(
      { error: getErrorMessage(error, 'No se pudo guardar el recuerdo.') },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request): Promise<Response> {
  try {
    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      return Response.json(
        { error: 'Falta configurar BLOB_READ_WRITE_TOKEN en Vercel.' },
        { status: 500 },
      );
    }

    const contentType = request.headers.get('content-type') ?? '';
    let id = '';
    let title = '';
    let description = '';
    let frameValue = '' as FrameVariant;
    let transform: PhotoTransform | undefined;
    let passcode = '';
    let replacementFile: Blob | null = null;

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      passcode = String(formData.get('passcode') ?? '');
      id = String(formData.get('id') ?? '').trim();
      title = String(formData.get('title') ?? '').trim();
      description = String(formData.get('description') ?? '').trim();
      frameValue = String(formData.get('frame') ?? '').trim() as FrameVariant;
      transform = parseTransform(formData.get('transform'));
      const rawFile = formData.get('file');
      if (rawFile instanceof Blob && rawFile.size > 0) {
        replacementFile = rawFile;
      }
    } else {
      const body = (await request.json()) as {
        id?: unknown;
        title?: unknown;
        description?: unknown;
        frame?: unknown;
        transform?: unknown;
        passcode?: unknown;
      };
      passcode = String(body.passcode ?? '');
      id = String(body.id ?? '').trim();
      title = String(body.title ?? '').trim();
      description = String(body.description ?? '').trim();
      frameValue = String(body.frame ?? '').trim() as FrameVariant;
      transform = normalizeTransform(body.transform);
    }

    const authError = checkPasscode(extractPasscode(request, passcode));
    if (authError) return authError;

    if (!id) {
      return Response.json({ error: 'Falta el id del recuerdo.' }, { status: 400 });
    }
    if (title.length < 1 || title.length > 120) {
      return Response.json(
        { error: 'El título debe tener entre 1 y 120 caracteres.' },
        { status: 400 },
      );
    }
    if (description.length < 1 || description.length > 320) {
      return Response.json(
        { error: 'El texto debe tener entre 1 y 320 caracteres.' },
        { status: 400 },
      );
    }
    if (!ALLOWED_FRAMES.has(frameValue)) {
      return Response.json(
        { error: 'El marco seleccionado no es válido.' },
        { status: 400 },
      );
    }

    const existing = await readMemoriesIndex();
    const index = existing.findIndex((item) => item.id === id);
    if (index === -1) {
      return Response.json({ error: 'Recuerdo no encontrado.' }, { status: 404 });
    }

    let imageUrl = existing[index].image;
    if (replacementFile) {
      if (replacementFile.size > MAX_FILE_BYTES) {
        return Response.json(
          { error: 'La imagen debe pesar máximo 4 MB.' },
          { status: 400 },
        );
      }
      if (!replacementFile.type || !replacementFile.type.startsWith('image/')) {
        return Response.json(
          { error: 'El archivo debe ser una imagen válida.' },
          { status: 400 },
        );
      }
      const uploaded = await put(`gallery/photos/${id}.webp`, replacementFile, {
        access: 'public',
        contentType: 'image/webp',
        addRandomSuffix: false,
        allowOverwrite: true,
      });
      imageUrl = uploaded.url;
    }

    const updatedMemory: StoredMemory = {
      ...existing[index],
      title,
      description,
      frame: frameValue,
      image: imageUrl,
      ...(transform ? { transform } : {}),
    };

    const nextList = [...existing];
    nextList[index] = updatedMemory;

    await put(INDEX_PATH, JSON.stringify(nextList, null, 2), {
      access: 'public',
      contentType: 'application/json',
      addRandomSuffix: false,
      allowOverwrite: true,
    });

    return Response.json({ memory: updatedMemory }, { status: 200 });
  } catch (error) {
    return Response.json(
      { error: getErrorMessage(error, 'No se pudo actualizar el recuerdo.') },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request): Promise<Response> {
  try {
    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      return Response.json(
        { error: 'Falta configurar BLOB_READ_WRITE_TOKEN en Vercel.' },
        { status: 500 },
      );
    }

    const body = (await request.json()) as {
      id?: unknown;
      passcode?: unknown;
    };

    const authError = checkPasscode(extractPasscode(request, body.passcode));
    if (authError) return authError;

    const id = String(body.id ?? '').trim();
    if (!id) {
      return Response.json({ error: 'Falta el id del recuerdo.' }, { status: 400 });
    }

    const existing = await readMemoriesIndex();
    const target = existing.find((item) => item.id === id);
    if (!target) {
      return Response.json({ error: 'Recuerdo no encontrado.' }, { status: 404 });
    }

    try {
      await del(target.image);
    } catch {
      // Si el blob de imagen ya no existe, continuamos eliminándolo del índice
    }

    const nextList = existing.filter((item) => item.id !== id);
    await put(INDEX_PATH, JSON.stringify(nextList, null, 2), {
      access: 'public',
      contentType: 'application/json',
      addRandomSuffix: false,
      allowOverwrite: true,
    });

    return Response.json({ deletedId: id }, { status: 200 });
  } catch (error) {
    return Response.json(
      { error: getErrorMessage(error, 'No se pudo eliminar el recuerdo.') },
      { status: 500 },
    );
  }
}
