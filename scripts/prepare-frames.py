#!/usr/bin/env python3
"""
Prepara múltiples imágenes de marcos en lote:
1. Lee imágenes desde scripts/frames-input/ (o rutas pasadas por CLI).
2. Elimina el fondo plano exterior (desde las esquinas) y el hueco interior
   (desde el centro) mediante flood-fill con tolerancia de color.
3. Recorta márgenes transparentes sobrantes, redimensiona (máx. 1000 px) y
   exporta a WebP con transparencia en scripts/frames-preview/.
4. Mide automáticamente la apertura interior (left, top, width, height en %).
5. Genera scripts/frames-preview/index.html con vista previa sobre tablero
   y un comando listo para conservar los que te gusten en src/assets/images/frames/.

Uso:
  python3 scripts/prepare-frames.py
  python3 scripts/prepare-frames.py --tolerance 32 --keep-all
  python3 scripts/prepare-frames.py ruta1.png ruta2.jpg
"""

from __future__ import annotations

import argparse
from collections import deque
import html
import json
from pathlib import Path
import shutil
import sys

from PIL import Image

SUPPORTED_EXTS = {".png", ".jpg", ".jpeg", ".webp", ".bmp"}


def color_dist(c1: tuple[int, int, int], c2: tuple[int, int, int]) -> float:
    return ((c1[0] - c2[0]) ** 2 + (c1[1] - c2[1]) ** 2 + (c1[2] - c2[2]) ** 2) ** 0.5


def flood_clear(
    px,
    w: int,
    h: int,
    seeds: list[tuple[int, int]],
    tolerance: float,
) -> None:
    visited = bytearray(w * h)
    queue: deque[tuple[int, int, tuple[int, int, int]]] = deque()

    for sx, sy in seeds:
        if 0 <= sx < w and 0 <= sy < h:
            idx = sy * w + sx
            if not visited[idx]:
                r, g, b, a = px[sx, sy]
                if a > 0:
                    visited[idx] = 1
                    queue.append((sx, sy, (r, g, b)))

    while queue:
        x, y, ref = queue.popleft()
        px[x, y] = (0, 0, 0, 0)
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < w and 0 <= ny < h:
                idx = ny * w + nx
                if not visited[idx]:
                    r, g, b, a = px[nx, ny]
                    if a == 0:
                        visited[idx] = 1
                        continue
                    if color_dist((r, g, b), ref) <= tolerance:
                        visited[idx] = 1
                        queue.append((nx, ny, ref))


def measure_opening(im: Image.Image) -> dict[str, float] | None:
    w, h = im.size
    px = im.load()
    cx, cy = w // 2, h // 2
    if px[cx, cy][3] >= 20:
        return None

    top = cy
    while top > 0 and px[cx, top][3] < 20:
        top -= 1
    bot = cy
    while bot < h - 1 and px[cx, bot][3] < 20:
        bot += 1

    ry = int((top + bot) * 0.55)
    left = cx
    while left > 0 and px[left, ry][3] < 20:
        left -= 1
    right = cx
    while right < w - 1 and px[right, ry][3] < 20:
        right += 1

    return {
        "left": round(left / w * 100, 1),
        "top": round(top / h * 100, 1),
        "width": round((right - left) / w * 100, 1),
        "height": round((bot - top) / h * 100, 1),
    }


def process_image(
    src_path: Path,
    out_dir: Path,
    tolerance: float,
    max_dim: int,
    quality: int,
) -> dict:
    im = Image.open(src_path).convert("RGBA")
    w, h = im.size
    px = im.load()

    outer_seeds = [
        (0, 0),
        (w - 1, 0),
        (0, h - 1),
        (w - 1, h - 1),
        (w // 2, 0),
        (w // 2, h - 1),
        (0, h // 2),
        (w - 1, h // 2),
    ]
    flood_clear(px, w, h, outer_seeds, tolerance)
    flood_clear(px, w, h, [(w // 2, h // 2)], tolerance)

    bbox = im.getbbox()
    if bbox:
        im = im.crop(bbox)

    scale = min(1.0, max_dim / max(im.size))
    if scale < 1.0:
        im = im.resize(
            (max(1, round(im.width * scale)), max(1, round(im.height * scale))),
            Image.Resampling.LANCZOS,
        )

    safe_stem = "".join(c if c.isalnum() or c in "-_" else "_" for c in src_path.stem).strip("_")
    out_name = f"{safe_stem or 'marco'}.webp"
    out_path = out_dir / out_name
    im.save(out_path, "WEBP", quality=quality, method=6)

    opening = measure_opening(im)
    return {
        "source": src_path.name,
        "output": out_name,
        "width": im.width,
        "height": im.height,
        "size_kb": max(1, round(out_path.stat().st_size / 1024)),
        "opening": opening,
    }


def build_preview_html(items: list[dict], out_dir: Path) -> Path:
    cards = []
    for item in items:
        opening = item["opening"]
        if opening:
            opening_text = (
                f"left: {opening['left']}% · top: {opening['top']}% · "
                f"width: {opening['width']}% · height: {opening['height']}%"
            )
        else:
            opening_text = "No se detectó hueco transparente en el centro"

        cards.append(
            f"""
            <article class="card">
              <div class="checker">
                <img src="{html.escape(item['output'])}" alt="{html.escape(item['output'])}" />
              </div>
              <div class="meta">
                <strong>{html.escape(item['output'])}</strong>
                <span>{item['width']}×{item['height']} · {item['size_kb']} KB</span>
                <code>{html.escape(opening_text)}</code>
              </div>
            </article>
            """
        )

    html_doc = f"""<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Vista previa de marcos</title>
  <style>
    body {{
      font-family: system-ui, sans-serif;
      background: #1a1714;
      color: #f9f0d9;
      margin: 0;
      padding: 2rem;
    }}
    h1 {{ font-weight: 500; margin-top: 0; }}
    p {{ color: #d8cdb3; }}
    .grid {{
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
      gap: 1.5rem;
      margin-top: 1.5rem;
    }}
    .card {{
      background: #26221d;
      border: 1px solid rgba(255, 240, 200, 0.16);
      border-radius: 16px;
      overflow: hidden;
    }}
    .checker {{
      height: 300px;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 1rem;
      background-image:
        linear-gradient(45deg, #d7d7d7 25%, transparent 25%),
        linear-gradient(-45deg, #d7d7d7 25%, transparent 25%),
        linear-gradient(45deg, transparent 75%, #d7d7d7 75%),
        linear-gradient(-45deg, transparent 75%, #d7d7d7 75%);
      background-size: 20px 20px;
      background-position: 0 0, 0 10px, 10px -10px, -10px 0;
      background-color: #efefef;
    }}
    img {{
      max-width: 100%;
      max-height: 100%;
      object-fit: contain;
    }}
    .meta {{
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
      padding: 0.9rem 1rem 1rem;
      font-size: 0.9rem;
    }}
    span {{ color: #d8cdb3; font-size: 0.8rem; }}
    code {{
      font-size: 0.72rem;
      color: #f4d692;
      background: rgba(0, 0, 0, 0.25);
      padding: 0.35rem 0.5rem;
      border-radius: 8px;
    }}
  </style>
</head>
<body>
  <h1>Vista previa de marcos ({len(items)})</h1>
  <p>Revisa los recortes. Para conservar los que te gusten, muévelos de <code>scripts/frames-preview/</code> a <code>src/assets/images/frames/</code>.</p>
  <div class="grid">
    {''.join(cards)}
  </div>
</body>
</html>
"""
    preview_path = out_dir / "index.html"
    preview_path.write_text(html_doc, encoding="utf-8")
    return preview_path


def main() -> int:
    parser = argparse.ArgumentParser(description="Prepara marcos WebP con vista previa.")
    parser.add_argument("files", nargs="*", help="Rutas de imágenes (por defecto scripts/frames-input/).")
    parser.add_argument("--tolerance", type=float, default=28.0, help="Tolerancia RGB del flood-fill (default: 28).")
    parser.add_argument("--max-dim", type=int, default=1000, help="Dimensión máxima en px (default: 1000).")
    parser.add_argument("--quality", type=int, default=88, help="Calidad WebP (default: 88).")
    parser.add_argument("--keep-all", action="store_true", help="Copia directamente los resultados a src/assets/images/frames/.")
    args = parser.parse_args()

    repo_root = Path(__file__).resolve().parent.parent
    input_dir = repo_root / "scripts" / "frames-input"
    preview_dir = repo_root / "scripts" / "frames-preview"
    frames_dir = repo_root / "src" / "assets" / "images" / "frames"

    input_dir.mkdir(parents=True, exist_ok=True)
    preview_dir.mkdir(parents=True, exist_ok=True)
    frames_dir.mkdir(parents=True, exist_ok=True)

    sources = [Path(p) for p in args.files] if args.files else sorted(
        p for p in input_dir.iterdir() if p.is_file() and p.suffix.lower() in SUPPORTED_EXTS
    )
    if not sources:
        print(f"No hay imágenes en {input_dir}. Coloca allí tus fotos o pásalas como argumentos.")
        return 0

    items = []
    for src in sources:
        if not src.exists():
            print(f"Omitido (no existe): {src}", file=sys.stderr)
            continue
        result = process_image(src, preview_dir, args.tolerance, args.max_dim, args.quality)
        items.append(result)
        if args.keep_all:
            shutil.copy2(preview_dir / result["output"], frames_dir / result["output"])
        print(f"OK  {result['source']} -> {result['output']} ({result['width']}x{result['height']}, {result['size_kb']} KB)")

    (preview_dir / "manifest.json").write_text(json.dumps(items, indent=2, ensure_ascii=False), encoding="utf-8")
    preview_path = build_preview_html(items, preview_dir)
    print(f"\nVista previa generada: {preview_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
