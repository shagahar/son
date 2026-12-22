"""Сырые посты -> карточки объявлений и статистика реальных цен продажи.

Телефоны, ники и ссылки из текста вырезаются: связь идёт через исходный пост в Telegram.
  python3 parse.py [курс_доллара]
"""
import json, pathlib, re, statistics, sys
from collections import defaultdict
from datetime import datetime, timedelta

ROOT = pathlib.Path(__file__).parent
CYR = dict(zip("абвгдезийклмнопрстуфхцэқғўҳыъьё", "a b v g d e z i y k l m n o p r s t u f x s e q g o h i   yo".split(" ")))
CYR.update({"ж": "j", "ч": "ch", "ш": "sh", "щ": "sh", "ю": "yu", "я": "ya", "ц": "ts", "ъ": "", "ь": "", "ё": "yo", "ы": "i", "э": "e"})


def lat(s):
    s = "".join(CYR.get(c, c) for c in s.lower())
    return re.sub(r"[ʻʼ’‘`'´]", "", s).replace("ş", "sh").replace("ç", "ch").replace("ö", "o").replace("õ", "o").replace("ğ", "g").replace("ĝ", "g")


MODELS = [  # порядок важен: частное раньше общего
    ("Nexia 3", r"ne(?:x|ks)i?y?a\W{0,3}(3|r3)\b|\br3\b"), ("Nexia 2", r"ne(?:x|ks)i?y?a\W{0,3}2\b"), ("Nexia", r"ne(?:x|ks)i?y?a"),
    ("Gentra", r"[gj]ent[iy]?ra"), ("Lacetti", r"la[cs]+et+i|lachet+i"), ("Cobalt", r"cobalt|kobalt"),
    ("Spark", r"spark"), ("Matiz", r"matiz"), ("Damas", r"damas"), ("Labo", r"\blabo\b"), ("Malibu", r"malibu(?!\s*bar)"),
    ("Onix", r"onix|oniks"), ("Tracker", r"tracker|treker|trekker"), ("Monza", r"monza"), ("Captiva", r"captiva|kaptiva"),
    ("Orlando", r"orlando"), ("Equinox", r"equinox"), ("Epica", r"epica|epika"), ("Tico", r"\btico\b|\btiko\b"),
    ("BYD", r"\bbyd\b|\bbid\b"), ("Kia", r"\bkia\b|\bk5\b"), ("Hyundai", r"hyundai|xyunday|elantra|sonata"),
    ("Chery", r"chery|cheri|tiggo"), ("Lada", r"\blada\b|jiguli|\bvaz|niva|priora|largus|\b210\d\b|\b211\d\b"),
]
MODELS = [(n, re.compile(p)) for n, p in MODELS]
REGIONS = [
    ("Андижан", "andijon|asaka|shahrixon|xojaobod|marhamat|oltinkul|oltinkol|izboskan|paxtaobod|qurgontepa|kurgontepa"),
    ("Наманган", "namangan|chust|kosonsoy|uychi|norin|turakurgon|toraqorgon|chortoq|uchqorgon|uchkurgon|mingbuloq|yangiqorgon"),
    ("Фергана", "fargona|fargona|margilon|qoqon|kukon|uchkuprik|quva|rishton|oltiariq|oltariq|bogdod|beshariq|quvasoy"),
    ("Бухара", "buxoro|gijduvon|vobkent|shofirkon|kogon|olot|jondor|romitan|peshku"), ("Самарканд", "samarqand|samarkand|urgut|kattaqorgon|jomboy"),
    ("Кашкадарья", "qashqadaryo|kashkadaryo|qarshi|karshi|shahrisabz|kitob"), ("Сурхандарья", "surxon|termiz|denov"),
    ("Хорезм", "xorazm|urganch|xiva"), ("Джизак", "jizzax|gallaorol"), ("Навои", "navoi"), ("Сырдарья", "sirdaryo|guliston|yangiyer"),
    ("Каракалпакстан", "nukus|qoraqalpoq"),
    ("Ташкент", "toshkent|tashkent|chilonzor|yunusobod|sergeli|yakkasaroy|uchtepa|yashnobod|yashnabod|olmazor|mirzo ulug|malika|chirchiq|angren|sunnat"),
]
REGIONS = [(n, re.compile(p)) for n, p in REGIONS]
SOLD = re.compile(r"\bsotildi\b|\bsotilibdi\b|\bsotilgan\b")
CREDIT = re.compile(r"variant|variyant|kredit|bolib|bulib|muddatli|borga|bosh|\boyga|\boy\b|\bbank")  # в строке «продано» это первый взнос, а не цена
SELL = re.compile(r"soti?ladi|sotuv|narx|ijara|\$|sena|prod")
NUM = r"(\d{1,3}(?:[ .,]\d{3})+|\d+(?:[.,]\d+)?)"


def num(s):
    s = s.strip()
    return float(re.sub(r"[ .,]", "", s)) if re.fullmatch(r"\d{1,3}([ .,]\d{3})+", s) else float(s.replace(",", "."))


def money(s, rate):
    """Первая внятная цена в строке, в долларах."""
    if m := re.search(NUM + r"\s*(?:\$|💲|u\.?e\b|dollar)", s) or re.search(r"\$\s*" + NUM, s):
        return num(m[1])
    if m := re.search(NUM + r"\s*(?:mln|mil|млн|🍋|m\b)\D{0,4}(\d{3})?", s):
        return (num(m[1]) * 1e6 + (int(m[2]) * 1e3 if m[2] else 0)) / rate
    if m := re.search(NUM + r"\s*(?:ming|min\b)", s):
        return num(m[1]) * 1e3 / rate
    if m := re.search(r"(\d{1,3}(?:[ .,]\d{3})+|\d{6,})\s*(?:som|sum)?", s):
        v = num(m[1])
        return v / rate if v >= 200_000 else None
    return None


def clean(t):
    t = re.sub(r"https?://\S+|t\.me/\S+|@\w+", "", t)
    t = re.sub(r"\+?\s*998[\d\s().-]{8,}\d|(?<!\d)\d{2}[\s.-]?\d{3}[\s.-]?\d{2}[\s.-]?\d{2}(?!\d)", "", t)
    # любые оставшиеся длинные номера (в том числе российские), кроме цен вида 561 000 000
    t = re.sub(r"(?:\+?\d[ ().-]*){9,}", lambda m: m[0] if re.fullmatch(r"\d{1,3}([ .]\d{3}){2,3}\s*", m[0]) else "", t)
    out = []
    for line in t.splitlines():
        line = re.sub(r"[ \t]+", " ", line).strip()
        if not re.search(r"\w", line) or re.match(r"^\W*(tel|telefon|nomer|telegram|chat|тел|номер|kanal|канал)\w*\W*$", line, re.I):
            continue
        if re.search(r"admin|zaklad|заклад|e.?lon berish|эълон бериш|reklama|реклама|mashina bozori|машина бозори", line, re.I):
            continue
        out.append(line)
    return "\n".join(out)[:520]


def views(v):
    if not v:
        return 0
    return int(float(v.rstrip("KM")) * {"K": 1e3, "M": 1e6}.get(v[-1], 1))


def phone_title(l):
    if m := re.search(r"i?phone\s*(air|se|x[sr]?|\d{1,2}e?)\W*(pro)?\W*(maks|max|promax|plus|mini)?", l):
        tail = " ".join(x for x in (("Pro" if m[2] else ""), {"maks": "Max", "max": "Max", "promax": "Pro Max", "plus": "Plus", "mini": "Mini"}.get(m[3], "")) if x)
        return f"iPhone {m[1].upper() if m[1][0] in 'xs' else m[1].capitalize()} {tail}".strip()
    if m := re.search(r"\b(samsung|redmi|xiaomi|poco|honor|vivo|oppo|realme|infinix|tecno|huawei|galaxy)\b[ \w+/-]{0,18}", l.split("\n")[0] + " " + " ".join(l.split("\n")[1:3])):
        return m[0].strip().title()
    if m := re.search(r"\b([asz]\d{2}(?:\s?ultra|\s?fe|\+)?)\b", l):
        return "Samsung " + m[1].upper()


def card(p, cat, rate):
    text = p["text"]
    if len(text) < 25:
        return None
    l = lat(text)
    lines = [re.sub(r"\s+", " ", x) for x in l.split("\n") if x.strip()]
    sold = bool(SOLD.search(l))
    if not SELL.search(l) and not sold:
        return None
    ask = got = None
    credit = False
    for x in lines:
        if SOLD.search(x):
            got = got or money(x, rate)
            credit = credit or bool(CREDIT.search(x))
        elif ask is None and re.search(r"narx|💰|💵|sena|💲", x) and not re.search(r"tolov|m²|kv", x):
            # «2,000$ пули борга» это взнос; но «7,350$ нактга, вариант бор» остаётся ценой
            ask = None if CREDIT.search(x) and not re.search(r"narx|nakt|naqd|naxt", x) or re.search(r"\bbank", x) else money(x, rate)
    title, model, year, km = None, None, None, None
    if cat == "auto":
        head = "\n".join(lines[:3])
        model = next((n for n, r in MODELS if r.search(head)), None)
        if m := re.search(r"yili\D{0,6}((?:19|20)\d\d)", l) or re.search(r"\b(20[012]\d)\b", head):
            year = int(m[1])
        if m := re.search(r"(?:probeg|yurgan)\D{0,6}" + NUM, l):
            km = num(m[1])
            km = int(km * 1000 if km < 1000 else km)
        if not model and not year:
            return None
        if model == "Lada" and (m := re.search(r"\b(21\d\d\d?)\b", head)):
            model = "Lada " + m[1]
        first = re.sub(r"(?i)#?(inomarka|inamorka|иномарка)|soti?ladi|сотилади|срочно|[#_*❗️🚘🔊]", " ", text.split("\n")[0])
        title = model or re.sub(r"\s+", " ", first).strip()[:40] or "Авто"
        lo, hi = 300, 150_000
    elif cat == "phone":
        title = phone_title(l)
        if not title:
            return None
        model, (lo, hi) = title, (15, 3000)
    elif cat == "home":
        rent = bool(re.search(r"ijara|arenda|kimlarga|qizlar", l))
        rooms = re.search(r"(\d)\s*(?:ta\s*)?[- ]?(?:xona|komnat)", l) or re.search(r"xona\w*\W{0,4}(\d)\b", l)
        kind = "участок" if re.search(r"uchastka", l) and not rooms else "дом" if re.search(r"hovli|xovli|kotej|\buy\b.*sotix", l) and "kvartira" not in l else "квартира"
        title = (f"{rooms[1]}-комн. " if rooms else "") + kind + (", аренда" if rent else "")
        title, cat = title[0].upper() + title[1:], "rent" if rent else "home"
        lo, hi = (30, 5000) if rent else (3000, 2_000_000)
    else:
        first = next((x for x in text.split("\n") if re.search(r"\w{3}", x)), "")
        title = re.sub(r"[^\w\s,.()-]", "", first).strip().replace("_", " ")[:48]
        lo, hi = 2, 5000
    if ask and not lo <= ask <= hi:
        ask = None
    if got and (credit or not lo <= got <= hi or (ask and not 0.6 <= got / ask <= 1.1)):
        got = None
    if ask is None and not sold:
        return None
    return {
        "id": p["post"], "cat": cat, "title": title, "model": model, "year": year, "km": km,
        "price": round(ask) if ask else None, "sold": sold, "got": round(got) if got else None, "credit": credit,
        "region": next((n for n, r in REGIONS if r.search(l)), None), "date": p["date"][:16],
        "views": views(p["views"]), "photo": p["photos"][0] if p["photos"] else None, "n": len(p["photos"]), "text": clean(text),
        "_tel": sorted(set(re.sub(r"\D", "", t)[-9:] for t in re.findall(r"\+?998[\d\s().-]{8,}\d|(?<!\d)\d{2}[\s.-]?\d{3}[\s.-]?\d{2}[\s.-]?\d{2}(?!\d)", text))),
    }


def main(rate):
    cards = []
    for cfg in json.loads((ROOT / "channels.json").read_text("utf8")):
        f = ROOT / "data" / "raw" / f"{cfg['c']}.jsonl"
        if f.exists():
            for line in f.read_text("utf8").splitlines():
                p = json.loads(line)
                if p["date"] and (c := card(p, cfg["cat"], rate)):
                    cards.append(c)
    cards.sort(key=lambda c: c["date"], reverse=True)
    # дубли: тот же телефон, модель и год — оставляем свежее; но проданное не теряем
    seen, uniq = set(), []
    for c in cards:
        keys = [(t, c["title"], c["year"], c["price"]) for t in c.pop("_tel")]
        if not c["sold"] and any(k in seen for k in keys):
            continue
        seen.update(keys)
        uniq.append(c)
    return uniq


def sales(cards):
    """Продажи за наличные с известной ценой. Пост-поздравление о той же сделке не считаем второй раз."""
    out, seen = [], []
    for c in sorted((c for c in cards if c["cat"] == "auto" and c["got"] and c["model"]), key=lambda c: (c["price"] is None, c["date"])):
        d = datetime.fromisoformat(c["date"])
        if c["price"] is None and any(m == c["model"] and g == c["got"] and (y == c["year"] or not c["year"]) and abs((d - t).days) <= 14 for m, y, g, t in seen):
            continue
        seen.append((c["model"], c["year"], c["got"], d))
        out.append({k: c[k] for k in ("id", "model", "year", "km", "price", "got", "region", "date")})
    # взносы без пометки «вариантга» выдают себя: сильно ниже медианы той же модели и года
    by = defaultdict(list)
    for c in out:
        by[c["model"], c["year"]].append(c["got"])
    ok = lambda c: len(v := by[c["model"], c["year"]]) < 3 or 0.65 <= c["got"] / statistics.median(v) <= 1.5
    return sorted(filter(ok, out), key=lambda c: c["date"], reverse=True)


if __name__ == "__main__":
    rate = float(sys.argv[1]) if len(sys.argv) > 1 else 12000.0
    cards = main(rate)
    sold = sales(cards)
    last = max(c["date"] for c in cards)
    # карточка «живая», но цена меньше половины реальных продаж: почти всегда взнос, а не цена
    known = defaultdict(list)
    for c in sold:
        known[c["model"], c["year"]].append(c["got"])
    def sane(c):
        v = known.get((c["model"], c["year"]), [])
        return c["cat"] != "auto" or len(v) < 5 or c["price"] >= 0.6 * statistics.median(v)
    fresh = (datetime.fromisoformat(last) - timedelta(days=45)).isoformat()
    live = [{k: v for k, v in c.items() if k not in ("sold", "got", "credit")} for c in cards if not c["sold"] and c["date"] >= fresh and sane(c)]
    out = ROOT / "web" / "data"
    out.mkdir(exist_ok=True)
    row = lambda xs: "[\n" + ",\n".join(json.dumps(x, ensure_ascii=False) for x in xs) + "\n]"
    (out / "listings.json").write_text(row(live), "utf8")
    (out / "sales.json").write_text(row(sold), "utf8")
    (out / "meta.json").write_text(json.dumps({"updated": last, "rate": rate}), "utf8")
    by = defaultdict(int)
    for c in live:
        by[c["cat"]] += 1
    pairs = [c["got"] / c["price"] - 1 for c in sold if c["price"]]
    print("живых объявлений:", dict(by), "| продаж с ценой:", len(sold), "| пар просили/продали:", len(pairs), "| медиана торга: %.1f%%" % (100 * statistics.median(pairs)))
