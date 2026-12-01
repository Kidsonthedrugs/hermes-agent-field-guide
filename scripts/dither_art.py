#!/usr/bin/env python3
"""Lossless 1-bit Bayer 4x4 dithering pipeline (#0000f2 ink / #ffffff paper)."""
from __future__ import annotations

import argparse
from pathlib import Path
from PIL import Image, ImageEnhance, ImageFilter, ImageOps

INK_RGB = (0, 0, 242)      # #0000f2
PAPER_RGB = (255, 255, 255)  # #ffffff

# Normalized Bayer 4x4 ordered threshold matrix (values in 0..255).
BAYER_4X4 = (
    (0, 8, 2, 10),
    (12, 4, 14, 6),
    (3, 11, 1, 9),
    (15, 7, 13, 5),
)


def extract_clean_luminance(img: Image.Image) -> Image.Image:
    """Extract clean ink luminance, removing JPEG ringing on blue-and-white scans."""
    rgb = img.convert("RGB")
    r, g, b = rgb.split()
    # Blue ink has near-zero R/G and high B; white paper has high R/G/B.
    # Averaging R and G isolates paper vs blue ink cleanly without blue-channel bias.
    get_px = lambda ch: list(ch.get_flattened_data() if hasattr(ch, "get_flattened_data") else ch.getdata())
    r_data = get_px(r)
    g_data = get_px(g)
    b_data = get_px(b)

    # If the source is grayscale/warm rather than blue-ink, blend standard luma.
    avg_rg_b_diff = sum(abs(bv - ((rv + gv) >> 1)) for rv, gv, bv in zip(r_data[::17], g_data[::17], b_data[::17])) / max(1, len(r_data[::17]))
    if avg_rg_b_diff > 20:
        luma_vals = [(rv + gv) >> 1 for rv, gv in zip(r_data, g_data)]
        gray = Image.new("L", rgb.size)
        gray.putdata(luma_vals)
    else:
        gray = rgb.convert("L")

    # Descreen pre-dithered inputs / JPEG ringing before resampling + 1-bit pass.
    gray = gray.filter(ImageFilter.GaussianBlur(0.85))
    gray = ImageOps.autocontrast(gray, cutoff=1)
    gray = ImageEnhance.Contrast(gray).enhance(1.25)
    return gray


def dither_bayer_1bit(gray: Image.Image) -> Image.Image:
    """Apply crisp 4x4 ordered Bayer dithering mapped strictly to #ffffff and #0000f2."""
    w, h = gray.size
    src = gray.load()
    out = Image.new("P", (w, h))
    # Palette index 0 = white (#ffffff), index 1 = Hermes blue (#0000f2).
    palette = list(PAPER_RGB) + list(INK_RGB) + [0] * (768 - 6)
    out.putpalette(palette)
    dst = out.load()

    thresholds = [[int((BAYER_4X4[y][x] + 0.5) * 255 / 16) for x in range(4)] for y in range(4)]
    for y in range(h):
        row_t = thresholds[y & 3]
        for x in range(w):
            dst[x, y] = 1 if src[x, y] < row_t[x & 3] else 0
    return out


def crop_aspect(img: Image.Image, target_w: int, target_h: int) -> Image.Image:
    """Center-crop and resize smoothly before final 1-bit Bayer pass."""
    src_w, src_h = img.size
    target_ratio = target_w / target_h
    src_ratio = src_w / src_h
    if src_ratio > target_ratio:
        new_w = int(round(src_h * target_ratio))
        left = (src_w - new_w) // 2
        cropped = img.crop((left, 0, left + new_w, src_h))
    else:
        new_h = int(round(src_w / target_ratio))
        top = (src_h - new_h) // 2
        cropped = img.crop((0, top, src_w, top + new_h))
    return cropped.resize((target_w, target_h), Image.Resampling.LANCZOS)


def process_image(
    src_path: Path,
    dst_png: Path,
    width: int = 900,
    height: int | None = None,
    webp_out: Path | None = None,
    og_webp_out: Path | None = None,
) -> tuple[int, int]:
    """Process one image into a crisp lossless 1-bit blue/white PNG (and optional WebP)."""
    with Image.open(src_path) as im:
        clean = extract_clean_luminance(im)
        w, h = clean.size
        if height is not None:
            target_h = height
            resized = crop_aspect(clean, width, target_h)
        else:
            target_h = max(1, int(round(h * (width / w))))
            resized = clean.resize((width, target_h), Image.Resampling.LANCZOS)
        pal_img = dither_bayer_1bit(resized)

        dst_png.parent.mkdir(parents=True, exist_ok=True)
        pal_img.save(dst_png, format="PNG", optimize=True)

        if webp_out is not None:
            webp_out.parent.mkdir(parents=True, exist_ok=True)
            pal_img.convert("RGB").save(webp_out, format="WEBP", lossless=True, quality=100)

        if og_webp_out is not None:
            og_gray = crop_aspect(clean, 1200, 630)
            og_pal = dither_bayer_1bit(og_gray)
            og_webp_out.parent.mkdir(parents=True, exist_ok=True)
            og_pal.convert("RGB").save(og_webp_out, format="WEBP", lossless=True, quality=100)

        return width, target_h


def main() -> int:
    root = Path(__file__).resolve().parent.parent
    parser = argparse.ArgumentParser(description="1-bit #0000f2/#ffffff Bayer dither pipeline")
    parser.add_argument("inputs", nargs="*", help="Input filenames inside assets/raw/ (or paths)")
    parser.add_argument("--width", type=int, default=900, help="Target width in px (900 hero, 1200 plate)")
    parser.add_argument("--height", type=int, default=None, help="Optional target height (center-crops cleanly to aspect)")
    parser.add_argument("--webp", action="store_true", help="Also emit lossless .webp next to PNG")
    parser.add_argument("--og-hero", action="store_true", help="Also emit 1200x630 assets/hero.webp")
    args = parser.parse_args()

    raw_dir = root / "assets" / "raw"
    art_dir = root / "assets" / "art"

    targets: list[Path] = []
    if args.inputs:
        for item in args.inputs:
            p = Path(item)
            targets.append(p if p.exists() else raw_dir / item)
    else:
        targets = sorted(p for p in raw_dir.iterdir() if p.suffix.lower() in {".png", ".jpg", ".jpeg", ".webp"})

    if not targets:
        raise SystemExit(f"No input images found in {raw_dir}")

    for src in targets:
        stem = src.stem
        out_png = art_dir / f"{stem}.png"
        out_webp = (art_dir / f"{stem}.webp") if args.webp else None
        og_webp = (root / "assets" / "hero.webp") if (args.og_hero or stem == "hero-temple") else None
        w, h = process_image(src, out_png, width=args.width, height=args.height, webp_out=out_webp, og_webp_out=og_webp)
        print(f"{src.name} -> {out_png.relative_to(root)} ({w}x{h}, {out_png.stat().st_size} bytes)")
        if og_webp:
            print(f"  updated {og_webp.relative_to(root)} (1200x630, {og_webp.stat().st_size} bytes)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
