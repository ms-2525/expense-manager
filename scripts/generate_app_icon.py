"""Generate Expense Manager app icons (budget-tracking style ring + $)."""

from __future__ import annotations

import math
import os
from PIL import Image, ImageDraw, ImageFont

OUT = os.path.join(os.path.dirname(__file__), "..", "assets", "images")
OUT = os.path.normpath(OUT)

BG = (0, 8, 20)  # #000814
SIZE = 1024

CYAN = (0, 180, 255)
BLUE = (37, 99, 255)
PURPLE = (139, 92, 246)
WHITE = (255, 255, 255)


def lerp(a: float, b: float, t: float) -> float:
    return a + (b - a) * t


def lerp_color(c1: tuple[int, int, int], c2: tuple[int, int, int], t: float) -> tuple[int, int, int]:
    return tuple(int(lerp(c1[i], c2[i], t)) for i in range(3))


def draw_gradient_arc(
    img: Image.Image,
    center: tuple[float, float],
    r_outer: float,
    r_inner: float,
    start_deg: float,
    end_deg: float,
    c_start: tuple[int, int, int],
    c_end: tuple[int, int, int],
    samples: int = 720,
) -> None:
    """Draw a thick annular arc with a color gradient along its length."""
    cx, cy = center
    draw = ImageDraw.Draw(img)
    span = end_deg - start_deg
    if span <= 0:
        span += 360
    for i in range(samples):
        t0 = i / samples
        t1 = (i + 1) / samples
        a0 = start_deg + span * t0
        a1 = start_deg + span * t1 + 0.45  # slight overlap avoids hairline gaps
        color = lerp_color(c_start, c_end, t0)
        pts: list[tuple[float, float]] = []
        segs = 4
        for j in range(segs + 1):
            a = math.radians(a0 + (a1 - a0) * (j / segs))
            pts.append((cx + r_outer * math.cos(a), cy - r_outer * math.sin(a)))
        for j in range(segs, -1, -1):
            a = math.radians(a0 + (a1 - a0) * (j / segs))
            pts.append((cx + r_inner * math.cos(a), cy - r_inner * math.sin(a)))
        draw.polygon(pts, fill=color)


def draw_rounded_cap(
    draw: ImageDraw.ImageDraw,
    cx: float,
    cy: float,
    r_mid: float,
    angle_deg: float,
    half_width: float,
    color: tuple[int, int, int],
) -> None:
    a = math.radians(angle_deg)
    x = cx + r_mid * math.cos(a)
    y = cy - r_mid * math.sin(a)
    draw.ellipse(
        [x - half_width, y - half_width, x + half_width, y + half_width],
        fill=color,
    )


def find_font(size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = [
        r"C:\Windows\Fonts\segoeuib.ttf",
        r"C:\Windows\Fonts\arialbd.ttf",
        r"C:\Windows\Fonts\arial.ttf",
        r"C:\Windows\Fonts\seguisb.ttf",
    ]
    for path in candidates:
        if os.path.exists(path):
            return ImageFont.truetype(path, size=size)
    return ImageFont.load_default()


def make_symbol_layer(
    size: int,
    *,
    transparent: bool = True,
    monochrome: bool = False,
    bg: tuple[int, int, int] | None = None,
) -> Image.Image:
    if transparent:
        img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    else:
        base = bg or BG
        img = Image.new("RGBA", (size, size), base + (255,))

    cx = cy = size / 2
    pad = size * 0.14
    r_outer = size / 2 - pad
    r_inner = r_outer * 0.72
    r_mid = (r_outer + r_inner) / 2
    half_w = (r_outer - r_inner) / 2

    # ~320° ring with a gap at the top-right
    start_deg = 55.0
    end_deg = 380.0  # 20 + 360

    ring = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    if monochrome:
        draw_gradient_arc(ring, (cx, cy), r_outer, r_inner, start_deg, end_deg, WHITE, WHITE, samples=900)
        rd = ImageDraw.Draw(ring)
        draw_rounded_cap(rd, cx, cy, r_mid, start_deg, half_w, WHITE)
        draw_rounded_cap(rd, cx, cy, r_mid, end_deg, half_w, WHITE)
    else:
        mid = start_deg + (end_deg - start_deg) * 0.5
        draw_gradient_arc(ring, (cx, cy), r_outer, r_inner, start_deg, mid, CYAN, BLUE, samples=500)
        draw_gradient_arc(ring, (cx, cy), r_outer, r_inner, mid, end_deg, BLUE, PURPLE, samples=500)
        rd = ImageDraw.Draw(ring)
        draw_rounded_cap(rd, cx, cy, r_mid, start_deg, half_w, CYAN)
        draw_rounded_cap(rd, cx, cy, r_mid, end_deg, half_w, PURPLE)

    img = Image.alpha_composite(img, ring)

    draw = ImageDraw.Draw(img)
    font = find_font(int(size * 0.42))
    text = "$"
    bbox = draw.textbbox((0, 0), text, font=font)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    tx = cx - tw / 2 - bbox[0]
    ty = cy - th / 2 - bbox[1] + size * 0.01

    dollar = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    ImageDraw.Draw(dollar).text((tx, ty), text, font=font, fill=WHITE + (255,))
    img = Image.alpha_composite(img, dollar)
    return img


def save_png(img: Image.Image, path: str, size: int | None = None) -> None:
    out = img
    if size and out.size != (size, size):
        out = out.resize((size, size), Image.Resampling.LANCZOS)
    out.save(path, "PNG", optimize=True)
    print(f"wrote {path} {out.size}")


def main() -> None:
    os.makedirs(OUT, exist_ok=True)
    scale = 0.88

    main_icon = make_symbol_layer(SIZE, transparent=False, monochrome=False, bg=BG)
    save_png(main_icon, os.path.join(OUT, "icon.png"), SIZE)

    fg = make_symbol_layer(SIZE, transparent=True, monochrome=False)
    fg_scaled = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    resized = fg.resize((int(SIZE * scale), int(SIZE * scale)), Image.Resampling.LANCZOS)
    off = (SIZE - resized.size[0]) // 2
    fg_scaled.paste(resized, (off, off), resized)
    save_png(fg_scaled, os.path.join(OUT, "android-icon-foreground.png"), SIZE)

    bg_img = Image.new("RGB", (SIZE, SIZE), BG)
    bg_path = os.path.join(OUT, "android-icon-background.png")
    bg_img.save(bg_path, "PNG", optimize=True)
    print(f"wrote {bg_path}")

    mono = make_symbol_layer(SIZE, transparent=True, monochrome=True)
    mono_scaled = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    resized_m = mono.resize((int(SIZE * scale), int(SIZE * scale)), Image.Resampling.LANCZOS)
    mono_scaled.paste(resized_m, (off, off), resized_m)
    save_png(mono_scaled, os.path.join(OUT, "android-icon-monochrome.png"), SIZE)

    # Android status-bar / tray icons must be white-only + transparent (no dark fill).
    save_png(mono, os.path.join(OUT, "notification-icon.png"), SIZE)

    splash = make_symbol_layer(SIZE, transparent=True, monochrome=False)
    save_png(splash, os.path.join(OUT, "splash-icon.png"), SIZE)

    save_png(main_icon, os.path.join(OUT, "favicon.png"), 48)
    print("done")


if __name__ == "__main__":
    main()
