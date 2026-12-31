#!/usr/bin/env python3
"""
prepare_assets.py
Builds assets/b64.json for the email template generator.

- Logo:  taken from ../../../../mrt-assets/logo.png (recolored, resized)
- Social: simple-icons SVGs (IG/FB/X/LI) rasterized to white PNGs
          using svglib + reportlab (no native cairo dependency).

Output: assets/b64.json  { LOGO, IG, FB, X, LI } each a base64 PNG data URI.

Usage:
    python prepare_assets.py
"""

import base64
import io
import json
import os
from pathlib import Path

from PIL import Image, ImageColor
import resvg_py

HERE = Path(__file__).resolve().parent
ASSETS = HERE / "assets"
REPO_ROOT = HERE.resolve().parents[2]
EMAIL_PUBLIC = REPO_ROOT / "frontend" / "public" / "email"
LOGO_PATH = REPO_ROOT / "frontend" / "src" / "assets" / "logo.png"

NAVY = "#0E1B3D"   # logo fill background
GOLD = "#E8A33D"   # logo dot accent
RED = "#ED3237"    # logo mark color
WHITE = "#FFFFFF"

SOCIALS = {
    "IG": ASSETS / "IG.svg",
    "FB": ASSETS / "FB.svg",
    "X": ASSETS / "X.svg",
    "LI": ASSETS / "LI.svg",
}

ICON_SIZE = 64  # px


def encode_png(png_bytes: bytes) -> str:
    return "data:image/png;base64," + base64.b64encode(png_bytes).decode("ascii")


def rasterize_svg(svg_path: Path, fill_hex: str, size: int = ICON_SIZE) -> bytes:
    """Render an SVG to a square PNG via resvg-py (no native deps)."""
    rgba = resvg_py.svg_to_bytes(
        svg_path=str(svg_path),
        width=size,
        height=size,
        background=None,
    )

    # Recolor: resvg renders the path in black; convert black -> fill_hex.
    im = Image.open(io.BytesIO(rgba)).convert("RGBA")
    target = ImageColor.getrgb(fill_hex) + (255,)
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            # Treat near-black, opaque pixels as icon glyph.
            if a > 20 and r < 60 and g < 60 and b < 60:
                px[x, y] = target
    buf = io.BytesIO()
    im.save(buf, format="PNG")
    return buf.getvalue()


def prepare_logo() -> bytes:
    """Recolor/resize mrt-assets/logo.png (already has the right palette)."""
    im = Image.open(LOGO_PATH).convert("RGBA")
    out = io.BytesIO()
    im.save(out, format="PNG")
    return out.getvalue()


def main() -> None:
    ASSETS.mkdir(parents=True, exist_ok=True)

    if not LOGO_PATH.exists():
        raise SystemExit(f"logo not found: {LOGO_PATH}")

    data = {"LOGO": encode_png(prepare_logo())}
    EMAIL_PUBLIC.mkdir(parents=True, exist_ok=True)
    for key, svg_path in SOCIALS.items():
        png = rasterize_svg(svg_path, fill_hex=WHITE)
        data[key] = encode_png(png)
        (EMAIL_PUBLIC / f"{key.lower()}.png").write_bytes(png)
        print(f"{key}: {len(png)} bytes PNG")

    logo = Image.open(LOGO_PATH).convert("RGBA")
    px = logo.load()
    for y in range(logo.height):
        for x in range(logo.width):
            r, g, b, a = px[x, y]
            if a > 0 and r < 120 and g < 120 and b < 120:
                px[x, y] = (255, 255, 255, a)
    logo.save(EMAIL_PUBLIC / "logo-white.png")

    out = ASSETS / "b64.json"
    out.write_text(json.dumps(data, indent=2), encoding="utf-8")
    print(f"Wrote {out}  keys={list(data.keys())}")


if __name__ == "__main__":
    main()
