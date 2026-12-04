"""Build the قاوم 2 icon set from the existing قاوم brand mark.

The mark (Qaf + mountain on a green tile) is used exactly as drawn - it is only
scaled and composited. A «قاوم 2» lockup is set underneath for the sizes where
the text can actually be read; small sizes keep the bare mark.
"""
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

MARK = '/tmp/qawem-repo/public/icons/brand-mark-1024.png'
OUT = '/home/sandbox/quran-app/client/public'


def to_ttf(src, dst):
    f = TTFont(src)
    f.flavor = None
    f.save(dst)


to_ttf('/tmp/qawem-repo/public/fonts/cairo-arabic-700.woff2', '/tmp/cairo-ar.ttf')
to_ttf('/tmp/qawem-repo/public/fonts/cairo-latin-700.woff2', '/tmp/cairo-lat.ttf')

mark = Image.open(MARK).convert('RGBA')
green = mark.getpixel((512, 700))


def rounded_tile(size, radius_ratio=0.172):
    tile = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(tile)
    d.rounded_rectangle([0, 0, size - 1, size - 1], radius=int(size * radius_ratio), fill=green)
    return tile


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
    # RTL: the word sits on the right, the digit to its left
    d.text((x + (wl[2] - wl[0]) + gap - wa[0], center_y - (wa[3] - wa[1]) / 2 - wa[1]),
           word, font=fa, fill=(255, 255, 255, 255))
    d.text((x - wl[0], center_y - (wl[3] - wl[1]) / 2 - wl[1]),
           digit, font=fl, fill=(255, 255, 255, 255))


def lockup(size):
    img = rounded_tile(size)
    inset = round(size * 0.045)
    art = round(size * 0.645)
    img.alpha_composite(mark.resize((art, art), Image.LANCZOS), ((size - art) // 2, inset))
    draw_word(img, size, inset + art + round(size * 0.115))
    return img


for s, name in [(1024, 'icon-1024.png'), (512, 'icon-512.png'), (192, 'icon-192.png'), (180, 'apple-touch-icon.png')]:
    lockup(s).save(f'{OUT}/{name}', optimize=True)
    print('wrote', name)

for s in (48, 32):
    mark.resize((s, s), Image.LANCZOS).save(f'{OUT}/favicon-{s}.png', optimize=True)
    print('wrote favicon', s)

mark.resize((192, 192), Image.LANCZOS).save(f'{OUT}/brand-mark.png', optimize=True)
print('wrote header mark')

m = lockup(512)
mask = Image.new('RGBA', (512, 512), green)
inner = m.resize((int(512 * 0.80), int(512 * 0.80)), Image.LANCZOS)
mask.alpha_composite(inner, ((512 - inner.width) // 2, (512 - inner.height) // 2))
mask.save(f'{OUT}/icon-maskable-512.png', optimize=True)
print('wrote maskable')
