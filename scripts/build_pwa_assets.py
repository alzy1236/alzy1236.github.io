from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "icons"
OUT.mkdir(parents=True, exist_ok=True)

INK = (36, 31, 63, 255)
INK_DEEP = (17, 14, 50, 255)
PAPER = (250, 245, 255, 255)
RED = (224, 104, 74, 255)
GOLD = (192, 145, 90, 255)


def font(size: int) -> ImageFont.FreeTypeFont:
    candidates = [
        "C:/Windows/Fonts/simkai.ttf",
        "C:/Windows/Fonts/STKAITI.TTF",
        "/usr/share/fonts/truetype/noto-serif-sc/NotoSerifSC-Bold.ttf",
        "/System/Library/Fonts/STHeiti Medium.ttc",
    ]
    for candidate in candidates:
        if Path(candidate).exists():
            return ImageFont.truetype(candidate, size=size)
    return ImageFont.load_default()


def rounded_rect(draw: ImageDraw.ImageDraw, box, radius, fill, outline=None, width=1):
    draw.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=width)


def draw_grain(image: Image.Image) -> Image.Image:
    import random

    random.seed(17)
    pixels = image.load()
    width, height = image.size
    for _ in range(width * height // 28):
        x = random.randrange(width)
        y = random.randrange(height)
        r, g, b, a = pixels[x, y]
        delta = random.randint(-6, 6)
        pixels[x, y] = (
            max(0, min(255, r + delta)),
            max(0, min(255, g + delta)),
            max(0, min(255, b + delta)),
            a,
        )
    return image


def build_icon(size: int, maskable: bool = False) -> Image.Image:
    scale = 4
    work = size * scale
    image = Image.new("RGBA", (work, work), INK)
    draw = ImageDraw.Draw(image)

    # Soft vignette rings for a tactile, paper-and-ink feel.
    for index in range(12, 0, -1):
        inset = int(work * (0.02 + index * 0.015))
        opacity = 8 + (12 - index) * 2
        draw.ellipse(
            (inset, inset, work - inset, work - inset),
            outline=(255, 248, 231, opacity),
            width=max(1, int(work * 0.002)),
        )

    # The central seal stays well inside the maskable safe zone.
    seal_size = int(work * (0.48 if maskable else 0.56))
    seal_left = (work - seal_size) // 2
    seal_top = (work - seal_size) // 2
    seal_box = (seal_left, seal_top, seal_left + seal_size, seal_top + seal_size)

    # A warm paper disc behind the seal.
    disc_pad = int(work * (0.115 if maskable else 0.09))
    draw.ellipse(
        (
            seal_left - disc_pad,
            seal_top - disc_pad,
            seal_left + seal_size + disc_pad,
            seal_top + seal_size + disc_pad,
        ),
        fill=PAPER,
    )

    # Red seal with a double-line border.
    rounded_rect(draw, seal_box, radius=int(seal_size * 0.08), fill=RED)
    border = max(2, int(seal_size * 0.035))
    inset = int(seal_size * 0.075)
    rounded_rect(
        draw,
        (seal_box[0] + inset, seal_box[1] + inset, seal_box[2] - inset, seal_box[3] - inset),
        radius=int(seal_size * 0.035),
        fill=None,
        outline=(255, 244, 224, 225),
        width=border,
    )

    glyph = "岸"
    glyph_font = font(int(seal_size * 0.72))
    bbox = draw.textbbox((0, 0), glyph, font=glyph_font)
    glyph_w = bbox[2] - bbox[0]
    glyph_h = bbox[3] - bbox[1]
    glyph_x = seal_left + (seal_size - glyph_w) / 2 - bbox[0]
    glyph_y = seal_top + (seal_size - glyph_h) / 2 - bbox[1] - int(seal_size * 0.015)
    draw.text((glyph_x, glyph_y), glyph, font=glyph_font, fill=(255, 247, 230, 255))

    # Small gold accent marks at the cardinal points.
    arm = int(work * 0.018)
    gap = int(work * (0.085 if maskable else 0.075))
    center = work // 2
    for start, end in (
        ((center - arm, center - gap), (center + arm, center - gap)),
        ((center - arm, center + gap), (center + arm, center + gap)),
    ):
        draw.line((start, end), fill=(*GOLD[:3], 190), width=max(2, int(work * 0.003)))

    image = draw_grain(image)
    image = image.filter(ImageFilter.GaussianBlur(radius=scale * 0.12))
    return image.resize((size, size), Image.Resampling.LANCZOS).convert("RGB")


def main() -> None:
    for size in (180, 192, 512):
        build_icon(size).save(OUT / f"icon-{size}.png", optimize=True)
    build_icon(512, maskable=True).save(OUT / "icon-maskable-512.png", optimize=True)
    print("wrote PWA icons to", OUT)


if __name__ == "__main__":
    main()
