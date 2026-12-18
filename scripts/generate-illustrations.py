#!/usr/bin/env python3
"""Generate the ILLUSTRATIVE images used by the demo content (V3.2).

Abstract, brand-coloured illustrations (no people, no real places) for news,
events, laboratories, research projects, activities and partner logos. Every
image carries a small "Illustration" tag so it is never mistaken for an
official photograph. Run:  python3 scripts/generate-illustrations.py
Output: public/illustrations/**
"""
import math
import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

OUT = Path(__file__).resolve().parent.parent / "public" / "illustrations"
W, H = 1280, 720

PURPLE = (101, 75, 153)
PURPLE_DEEP = (36, 26, 58)
ORANGE = (241, 77, 32)
NAVY = (3, 31, 66)
TEAL = (14, 143, 134)
BLUE = (47, 99, 179)
SOFT = (243, 240, 249)

PALETTES = {
    "purple": (PURPLE_DEEP, PURPLE, ORANGE),
    "navy": (NAVY, BLUE, ORANGE),
    "teal": (NAVY, TEAL, (255, 255, 255)),
    "dusk": (PURPLE_DEEP, NAVY, ORANGE),
    "warm": ((92, 30, 12), ORANGE, (255, 214, 190)),
    "light": (SOFT, (214, 205, 235), PURPLE),
}

try:
    FONT = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 22)
    FONT_BIG = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 120)
except OSError:  # pragma: no cover
    FONT = FONT_BIG = ImageFont.load_default()


def gradient(a, b):
    img = Image.new("RGB", (W, H), a)
    px = img.load()
    for y in range(H):
        for x in range(0, W, 2):
            t = (x / W) * 0.65 + (y / H) * 0.35
            c = tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))
            px[x, y] = c
            if x + 1 < W:
                px[x + 1, y] = c
    return img


def alpha(c, a):
    return (c[0], c[1], c[2], a)


def pattern(draw, kind, accent, rnd):
    if kind == "network":
        nodes = [(rnd.randint(40, W - 40), rnd.randint(40, H - 40)) for _ in range(46)]
        for i, p in enumerate(nodes):
            for q in nodes[i + 1:]:
                d = math.dist(p, q)
                if d < 210:
                    draw.line([p, q], fill=alpha((255, 255, 255), int(110 * (1 - d / 210))), width=2)
        for p in nodes:
            r = rnd.choice([4, 5, 7, 10])
            draw.ellipse([p[0] - r, p[1] - r, p[0] + r, p[1] + r], fill=alpha(accent if r > 7 else (255, 255, 255), 230))
    elif kind == "circuit":
        for _ in range(38):
            x, y = rnd.randrange(0, W, 40), rnd.randrange(0, H, 40)
            pts = [(x, y)]
            for _ in range(rnd.randint(2, 5)):
                if rnd.random() < 0.5:
                    x += rnd.choice([-1, 1]) * rnd.randrange(40, 240, 40)
                else:
                    y += rnd.choice([-1, 1]) * rnd.randrange(40, 200, 40)
                pts.append((x, y))
            draw.line(pts, fill=alpha((255, 255, 255), 120), width=3)
            ex, ey = pts[-1]
            draw.ellipse([ex - 7, ey - 7, ex + 7, ey + 7], outline=alpha(accent, 255), width=3)
    elif kind == "grid":
        base = H - 90
        for i in range(18):
            x = 90 + i * 62
            h = rnd.randint(60, 420)
            draw.rounded_rectangle([x, base - h, x + 36, base], radius=4, fill=alpha((255, 255, 255), 70 + i * 6))
        pts = [(90 + i * 62 + 18, base - rnd.randint(140, 480)) for i in range(18)]
        draw.line(pts, fill=alpha(accent, 255), width=5)
        for p in pts:
            draw.ellipse([p[0] - 7, p[1] - 7, p[0] + 7, p[1] + 7], fill=alpha(accent, 255))
    elif kind == "waves":
        for k in range(14):
            amp = 30 + k * 6
            off = k * 38
            pts = [(x, H / 2 + math.sin((x + off * 3) / (90 + k * 6)) * amp + (k - 7) * 22) for x in range(0, W + 10, 10)]
            draw.line(pts, fill=alpha(accent if k % 4 == 0 else (255, 255, 255), 90 + k * 8), width=3)
    elif kind == "shield":
        cx, cy = W * 0.68, H * 0.5
        for k in range(9, 0, -1):
            r = k * 46
            pts = [(cx + r * math.cos(math.pi / 3 * i + math.pi / 6), cy + r * math.sin(math.pi / 3 * i + math.pi / 6)) for i in range(6)]
            draw.polygon(pts, outline=alpha((255, 255, 255), 40 + k * 18), width=3)
        draw.ellipse([cx - 34, cy - 34, cx + 34, cy + 34], fill=alpha(accent, 255))
    elif kind == "blocks":
        for _ in range(60):
            x, y = rnd.randrange(0, W, 48), rnd.randrange(0, H, 48)
            s = rnd.choice([40, 88, 136])
            col = accent if rnd.random() < 0.12 else (255, 255, 255)
            draw.rectangle([x, y, x + s, y + s], outline=alpha(col, 140), width=2)
    elif kind == "orbit":
        cx, cy = W * 0.62, H * 0.5
        for k in range(1, 9):
            draw.ellipse([cx - k * 60, cy - k * 34, cx + k * 60, cy + k * 34], outline=alpha((255, 255, 255), 60 + k * 15), width=2)
            a = rnd.random() * math.tau
            px, py = cx + k * 60 * math.cos(a), cy + k * 34 * math.sin(a)
            draw.ellipse([px - 8, py - 8, px + 8, py + 8], fill=alpha(accent if k % 3 == 0 else (255, 255, 255), 255))


def tag(img, text="ILLUSTRATION · رسم توضيحي"):
    d = ImageDraw.Draw(img, "RGBA")
    label = "ILLUSTRATION"
    w = d.textlength(label, font=FONT)
    d.rounded_rectangle([W - w - 44, H - 52, W - 18, H - 18], radius=6, fill=(0, 0, 0, 120))
    d.text((W - w - 31, H - 47), label, font=FONT, fill=(255, 255, 255, 235))
    return img


def make(name, palette="purple", kind="network", seed=1, sub="", motif=None):
    a, b, accent = PALETTES[palette]
    rnd = random.Random(seed)
    img = gradient(a, b).convert("RGBA")
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    pattern(ImageDraw.Draw(layer, "RGBA"), kind, accent, rnd)
    if motif:
        md = ImageDraw.Draw(layer, "RGBA")
        md.text((70, H - 220), motif, font=FONT_BIG, fill=(255, 255, 255, 46))
    glow = layer.filter(ImageFilter.GaussianBlur(6))
    img = Image.alpha_composite(img, glow)
    img = Image.alpha_composite(img, layer)
    img = tag(img).convert("RGB")
    path = OUT / sub / f"{name}.jpg"
    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path, "JPEG", quality=80, optimize=True, progressive=True)


IMAGES = [
    # laboratories
    ("lab-ai", "purple", "network", 11, "labs", "AI"),
    ("lab-security", "navy", "shield", 12, "labs", "SEC"),
    ("lab-networks", "dusk", "circuit", 13, "labs", "NET"),
    ("lab-data", "teal", "grid", 14, "labs", "DATA"),
    ("lab-systems", "purple", "blocks", 15, "labs", "IS"),
    ("lab-digital", "warm", "waves", 16, "labs", "DI"),
    ("lab-ai-2", "dusk", "orbit", 17, "labs", None),
    ("lab-security-2", "navy", "circuit", 18, "labs", None),
    # research
    ("research-vision", "purple", "orbit", 21, "research", None),
    ("research-nlp", "dusk", "waves", 22, "research", None),
    ("research-security", "navy", "shield", 23, "research", None),
    ("research-health", "teal", "network", 24, "research", None),
    ("research-learning", "purple", "grid", 25, "research", None),
    ("research-archives", "warm", "blocks", 26, "research", None),
    ("research-hero", "dusk", "network", 27, "research", None),
    # news
    ("news-1", "purple", "network", 31, "news", None),
    ("news-2", "navy", "grid", 32, "news", None),
    ("news-3", "teal", "circuit", 33, "news", None),
    ("news-4", "dusk", "orbit", 34, "news", None),
    ("news-5", "warm", "waves", 35, "news", None),
    ("news-6", "purple", "blocks", 36, "news", None),
    ("news-7", "navy", "shield", 37, "news", None),
    ("news-8", "teal", "network", 38, "news", None),
    ("gallery-1", "purple", "circuit", 41, "news", None),
    ("gallery-2", "navy", "network", 42, "news", None),
    ("gallery-3", "dusk", "grid", 43, "news", None),
    ("gallery-4", "teal", "orbit", 44, "news", None),
    ("gallery-5", "warm", "blocks", 45, "news", None),
    ("gallery-6", "purple", "waves", 46, "news", None),
    # events
    ("event-1", "dusk", "network", 51, "events", None),
    ("event-2", "purple", "orbit", 52, "events", None),
    ("event-3", "navy", "circuit", 53, "events", None),
    ("event-4", "teal", "grid", 54, "events", None),
    ("event-5", "warm", "network", 55, "events", None),
    ("event-6", "purple", "shield", 56, "events", None),
    # activities
    ("activity-club", "purple", "network", 61, "activities", None),
    ("activity-hackathon", "warm", "circuit", 62, "activities", None),
    ("activity-workshop", "teal", "blocks", 63, "activities", None),
    ("activity-competition", "navy", "orbit", 64, "activities", None),
    ("activity-community", "dusk", "waves", 65, "activities", None),
    ("activity-projects", "purple", "grid", 66, "activities", None),
    # departments / programme / generic
    ("department-cs", "purple", "circuit", 71, "departments", "CS"),
    ("department-ai", "dusk", "network", 72, "departments", "AI"),
    ("department-is", "navy", "blocks", 73, "departments", "IS"),
    ("department-di", "teal", "waves", 74, "departments", "DI"),
    ("programme-cit", "purple", "orbit", 75, "programmes", None),
    ("partnerships-hero", "navy", "network", 81, "partnerships", None),
    ("quality-hero", "purple", "grid", 82, "quality", None),
    ("academic-hero", "dusk", "blocks", 83, "academic", None),
]

PARTNERS = [
    ("nile-data-labs", "NDL", "Nile Data Labs", PURPLE),
    ("delta-cloud-systems", "DCS", "Delta Cloud Systems", NAVY),
    ("sinai-secure", "SS", "Sinai Secure", TEAL),
    ("cairo-health-informatics", "CHI", "Cairo Health Informatics", ORANGE),
    ("red-sea-robotics", "RSR", "Red Sea Robotics", BLUE),
    ("east-delta-university-network", "EDN", "East Delta University Network", PURPLE_DEEP),
    ("ramadan-industrial-hub", "RIH", "Ramadan Industrial Hub", (92, 30, 12)),
    ("open-code-egypt", "OCE", "Open Code Community", TEAL),
]


def partner_svg(slug, initials, name, color):
    hexc = "#%02x%02x%02x" % color
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 120" role="img" aria-label="{name} (illustrative logo)">
  <rect width="320" height="120" rx="14" fill="#ffffff"/>
  <rect x="14" y="14" width="92" height="92" rx="18" fill="{hexc}"/>
  <text x="60" y="72" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="{34 if len(initials) < 3 else 28}" font-weight="700" fill="#ffffff">{initials}</text>
  <text x="122" y="58" font-family="Arial, Helvetica, sans-serif" font-size="17" font-weight="700" fill="#241a3a">{name if len(name) < 20 else name[:19] + "…"}</text>
  <text x="122" y="82" font-family="Arial, Helvetica, sans-serif" font-size="12" fill="#696969">Illustrative partner</text>
</svg>
'''
    p = OUT / "partners" / f"{slug}.svg"
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(svg)


if __name__ == "__main__":
    for name, pal, kind, seed, sub, motif in IMAGES:
        make(name, pal, kind, seed, sub, motif)
    for args in PARTNERS:
        partner_svg(*args)
    print(f"wrote {len(IMAGES)} images and {len(PARTNERS)} partner logos to {OUT}")
