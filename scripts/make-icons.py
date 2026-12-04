"""Build the قاوم 2 icon set from the existing قاوم brand mark.

The mark (Qaf + mountain on a green tile) is used exactly as drawn - it is only
scaled and composited. A «قاوم 2» lockup is set underneath for the sizes where
the text can actually be read; small sizes keep the bare mark.

Maskable icons must survive a circular crop (Android), so the whole lockup is
scaled into the safe circle instead of touching the edges.
"""
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

MARK = '/tmp/qawem-repo/public/icons/brand-mark-1024.png'
OUT = '/home/sandbox/quran-app/client/public'
BASE = 1024


def to_ttf(src, dst):
    f = TTFont(src)
    f.flavor = None
    f.save(dst)


to_ttf('/tmp/qawem-repo/public/fonts/cairo-arabic-700.woff2', '/tmp/cairo-ar.ttf')
to_ttf('/tmp/qawem-repo/public/fonts/cairo-latin-700.woff2', '/tmp/cairo-lat.ttf')

mark = Image.open(MARK).convert('RGBA')
green = mark.getpixel((512, 700))


def draw_word(img, size, center_y):
    """«قاوم 2» centred horizontally, with the digit from the Latin cut."""
    d = ImageDraw.Draw(img)
    fa = ImageFont.truetype('/tmp/cairo-ar.ttf', round(size * 0.175))
    fl = ImageFont.truetype('/tmp/cairo-lat.ttf', round(size * 0.175))
    word, digit = 'قاوم', '2'
    wa = d.textbbox((0, 0), word, font=fa)
    wl = d.textbbox((0, 0), digit, font=fl)
    gap = round(size * 0.022)
    total = (wa[2] - wa[0]) + gap + (wl[2] - wl[0])
    x = (size - total) / 2
    d.text((x + (wl[2] - wl[0]) + gap - wa[0], center_y - (wa[3] - wa[1]) / 2 - wa[1]),
           word, font=fa, fill=(255, 255, 255, 255))
    d.text((x - wl[0], center_y - (wl[3] - wl[1]) / 2 - wl[1]),
           digit, font=fl, fill=(255, 255, 255, 255))


def art():
    """The lockup on transparent background at BASE resolution."""
    img = Image.new('RGBA', (BASE, BASE), (0, 0, 0, 0))
    inset = round(BASE * 0.045)
    size = round(BASE * 0.645)
    img.alpha_composite(mark.resize((size, size), Image.LANCZOS), ((BASE - size) // 2, inset))
    draw_word(img, BASE, inset + size + round(BASE * 0.115))
    return img


LOCKUP = art()
BBOX = LOCKUP.getbbox()


def tile(size, radius_ratio=None):
    tile = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(tile)
    if radius_ratio is None:
        d.rectangle([0, 0, size - 1, size - 1], fill=green)
    else:
        d.rounded_rectangle([0, 0, size - 1, size - 1], radius=int(size * radius_ratio), fill=green)
    return tile


def compose(size, frac, radius_ratio=0.172):
    """Green tile with the lockup scaled to `frac` of the tile, centred."""
    img = tile(size, radius_ratio)
    box = round(size * frac)
    art_img = LOCKUP.crop(BBOX)
    ratio = box / max(art_img.width, art_img.height)
    art_img = art_img.resize((max(1, round(art_img.width * ratio)), max(1, round(art_img.height * ratio))), Image.LANCZOS)
    img.alpha_composite(art_img, ((size - art_img.width) // 2, (size - art_img.height) // 2))
    return img


for s, name, frac in [
    (1024, 'icon-1024.png', 0.86),
    (512, 'icon-512.png', 0.86),
    (192, 'icon-192.png', 0.86),
]:
    compose(s, frac).save(f'{OUT}/{name}', optimize=True)
    print('wrote', name)

compose(180, 0.80, radius_ratio=None).save(f'{OUT}/apple-touch-icon.png', optimize=True)
print('wrote apple-touch-icon')

compose(512, 0.52, radius_ratio=None).save(f'{OUT}/icon-maskable-512.png', optimize=True)
print('wrote maskable')

for s in (48, 32):
    mark.resize((s, s), Image.LANCZOS).save(f'{OUT}/favicon-{s}.png', optimize=True)
    print('wrote favicon', s)

mark.resize((192, 192), Image.LANCZOS).save(f'{OUT}/brand-mark.png', optimize=True)
print('wrote header mark')
