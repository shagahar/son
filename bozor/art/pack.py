# Вырезает фон у art/raw/*.png и кладёт сжатые картинки в web/img. Нужны macOS и Pillow.
# Сначала: swiftc -O art/cut.swift -o art/cut
import glob, os, subprocess
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__)); os.chdir(here); os.makedirs('out', exist_ok=True)
todo = [x for f in sorted(glob.glob('raw/*.png')) if not os.path.exists(f.replace('raw', 'out')) for x in (f, f.replace('raw', 'out'))]
if todo: subprocess.run(['./cut'] + todo, check=True)
for f in sorted(glob.glob('out/*.png')):
    im = Image.open(f).convert('RGBA'); im.thumbnail((420, 420), Image.LANCZOS); im.save('../web/img/' + os.path.basename(f)[:-4] + '.webp', quality=86, method=6)
