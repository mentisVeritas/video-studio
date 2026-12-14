#!/usr/bin/env python3
"""Подготовка фото пользователя для сцены `photo` (фото не «плывёт», а встраивается в композицию).

    .venv/bin/python scripts/photo_prep.py <фото...> --id <ролик> [--hq] [--no-cut]

Для каждого фото → public/photos/<ролик>/<имя>/:
  photo.jpg   — копия (длинная сторона ≤ 2400 px)
  cutout.png  — объект без фона (rembg; --hq — точнее и медленнее, модель ~170 МБ; по умолчанию u2netp ~5 МБ)
  bg.jpg      — размытая копия для фона
  meta.json   — размеры, рамка объекта bbox, палитра (5 цветов), доля объекта в кадре
И печатает готовый фрагмент сцены для сценария: {"type": "photo", "src": ..., "meta": {...}}.
Модели rembg кешируются в models/rembg (не в git).
"""
import argparse
import json
import os
import sys
from pathlib import Path

from PIL import Image, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parent.parent
os.environ.setdefault("U2NET_HOME", str(ROOT / "models" / "rembg"))


def palette(im: Image.Image, n: int = 5) -> list[str]:
    small = im.convert("RGB").resize((160, 160))
    q = small.quantize(colors=n, method=Image.Quantize.MEDIANCUT)
    pal = q.getpalette()[: n * 3]
    counts = sorted(q.getcolors(), reverse=True)
    out = []
    for _, idx in counts:
        r, g, b = pal[idx * 3 : idx * 3 + 3]
        out.append(f"#{r:02x}{g:02x}{b:02x}")
    return out


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("images", nargs="+")
    ap.add_argument("--id", required=True, help="id ролика (папка public/photos/<id>/)")
    ap.add_argument("--hq", action="store_true", help="точная вырезка (isnet-general-use)")
    ap.add_argument("--no-cut", action="store_true", help="без вырезки объекта")
    args = ap.parse_args()

    session = None
    if not args.no_cut:
        try:
            from rembg import new_session

            session = new_session("isnet-general-use" if args.hq else "u2netp")
        except Exception as e:  # rembg не установлен или модель не скачалась — работаем без вырезки
            print(f"⚠ вырезка недоступна ({e}); сцены photo будут без слоя объекта", file=sys.stderr)

    frags = []
    for src in args.images:
        p = Path(src)
        name = "".join(c if c.isalnum() or c in "-_" else "-" for c in p.stem.lower())[:40] or "photo"
        out = ROOT / "public" / "photos" / args.id / name
        out.mkdir(parents=True, exist_ok=True)
        im = ImageOps.exif_transpose(Image.open(p)).convert("RGB")
        im.thumbnail((2400, 2400))
        im.save(out / "photo.jpg", quality=90)
        im.resize((max(1, im.width // 4), max(1, im.height // 4))).filter(ImageFilter.GaussianBlur(12)).resize(im.size).save(out / "bg.jpg", quality=85)
        meta = {"w": im.width, "h": im.height, "palette": palette(im), "cutout": False, "bbox": [0, 0, im.width, im.height], "subject": 1.0}
        if session is not None:
            from rembg import remove

            cut = remove(im, session=session)
            bb = cut.getchannel("A").point(lambda a: 255 if a > 40 else 0).getbbox()
            if bb:
                cut.save(out / "cutout.png")
                area = (bb[2] - bb[0]) * (bb[3] - bb[1]) / (im.width * im.height)
                meta.update({"cutout": True, "bbox": list(bb), "subject": round(area, 3)})
        (out / "meta.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2))
        frag = {"type": "photo", "duration": 3.5, "src": f"photos/{args.id}/{name}", "meta": meta, "layout": "depth" if meta["cutout"] and meta["subject"] < 0.75 else "split", "title": "", "voiceover": ""}
        frags.append(frag)
        print(f"✓ {p.name} → public/photos/{args.id}/{name}/ (вырезка: {'да' if meta['cutout'] else 'нет'}, объект {meta['subject']:.0%})", file=sys.stderr)
    print(json.dumps(frags, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
