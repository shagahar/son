"""Складывает фото свежих объявлений в листы web/data/sheet<N>.jpg (ссылки Telegram CDN со временем устаревают).
  python3 photos.py [сколько]"""
import io, json, pathlib, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageOps

ROOT = pathlib.Path(__file__).parent
WEB, CACHE = ROOT / "web" / "data", ROOT / "data" / "photos"
N = int(sys.argv[1]) if len(sys.argv) > 1 else 240
SHARE = {"auto": .55, "phone": .2, "rent": .1, "home": .08, "things": .07}
W, H, COLS, ROWS = 420, 350, 5, 8


def fetch(c):
    f = CACHE / (c["id"].replace("/", "-") + ".jpg")
    try:
        if not f.exists():
            with urllib.request.urlopen(c["photo"], timeout=15) as r:
                ImageOps.fit(Image.open(io.BytesIO(r.read())).convert("RGB"), (480, 400)).save(f, "JPEG", quality=80)
        return c, Image.open(f).convert("RGB").resize((W, H))
    except Exception as e:
        print(c["id"], e)


L = json.loads((WEB / "listings.json").read_text("utf8"))
CACHE.mkdir(parents=True, exist_ok=True)
for c in L:
    c.pop("tile", None)
pick = [c for cat, s in SHARE.items() for c in [c for c in L if c["cat"] == cat and c["photo"]][: int(N * s)]]
pick.sort(key=lambda c: c["date"], reverse=True)
with ThreadPoolExecutor(8) as ex:
    got = [x for x in ex.map(fetch, pick) if x]
for old in WEB.glob("sheet*.jpg"):
    old.unlink()
for s in range(0, len(got), COLS * ROWS):
    sheet = Image.new("RGB", (W * COLS, H * ROWS))
    for i, (c, im) in enumerate(got[s:s + COLS * ROWS]):
        sheet.paste(im, (i % COLS * W, i // COLS * H))
        c["tile"] = [s // (COLS * ROWS), i % COLS, i // COLS]
    sheet.save(WEB / f"sheet{s // (COLS * ROWS)}.jpg", "JPEG", quality=66, optimize=True)
(WEB / "listings.json").write_text("[\n" + ",\n".join(json.dumps(x, ensure_ascii=False) for x in L) + "\n]", "utf8")
print("фото:", len(got))
