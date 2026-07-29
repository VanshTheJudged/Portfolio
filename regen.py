"""Regenerate WebP derivatives at higher quality (quality 92, method 6).
Pickaxes are gone — replaced by inline SVG in index.html."""
import os
from PIL import Image

TARGETS = {
    'avatar.png':      920,   # CSS ~460px display, retina 2x
    'Dog.png':         320,   # CSS ~132px display (fallback only)
    'BlackEnder.png':  420,   # CSS ~168px display, retina
    'WhiteEnder.png':  420,
}

total_before = total_after = 0
for name, width in TARGETS.items():
    if not os.path.exists(name):
        print('MISSING', name); continue
    with Image.open(name) as im:
        im = im.convert('RGBA' if im.mode in ('RGBA', 'LA', 'P') else 'RGB')
        if im.width > width:
            im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
        out = os.path.splitext(name)[0] + '.webp'
        im.save(out, 'WEBP', quality=92, method=6)
    src, dst = os.path.getsize(name), os.path.getsize(out)
    total_before += src
    total_after += dst
    print(f'{name:20s} {im.size[0]:4d}x{im.size[1]:<4d}  {src/1024:6.0f} KB -> {dst/1024:6.0f} KB WebP')

print(f'\nTotal WebP payload: {total_after/1024:.0f} KB')
