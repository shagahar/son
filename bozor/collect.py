"""Собирает посты открытых каналов через публичное веб-превью t.me/s/<канал>.

Без аккаунтов и юзерботов. Один запрос за раз на канал, пауза между страницами;
при 429 канал останавливается. Сырые посты складываются в data/raw/<канал>.jsonl.
  python3 collect.py            история по числу страниц из channels.json
  python3 collect.py --fresh    только последние 2 страницы (для запуска по расписанию)
"""
import json, pathlib, re, sys, time, urllib.error, urllib.request
from concurrent.futures import ThreadPoolExecutor
from bs4 import BeautifulSoup

ROOT = pathlib.Path(__file__).parent
RAW = ROOT / "data" / "raw"
PAUSE = 0.35


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (compatible; bozor-prototype)"})
    with urllib.request.urlopen(req, timeout=20) as r:
        return r.read().decode("utf8", "ignore")


def posts(page):
    for m in BeautifulSoup(page, "lxml").select(".tgme_widget_message[data-post]"):
        text = m.select_one(".tgme_widget_message_text.js-message_text") or m.select_one(".tgme_widget_message_text")
        if text:
            for br in text.find_all("br"):
                br.replace_with("\n")
        photos = [re.search(r"url\('([^']+)'", p.get("style", "")) for p in m.select(".tgme_widget_message_photo_wrap")]
        when = m.select_one("time[datetime]")
        views = m.select_one(".tgme_widget_message_views")
        yield {
            "post": m["data-post"],
            "date": when["datetime"] if when else None,
            "views": views.text if views else None,
            "text": text.get_text("").strip() if text else "",
            "photos": [p.group(1) for p in photos if p],
        }


def channel(cfg, fresh):
    name, seen, before = cfg["c"], {}, None
    f = RAW / f"{name}.jsonl"
    if f.exists():
        seen = {p["post"]: p for p in map(json.loads, f.read_text("utf8").splitlines())}
    for _ in range(2 if fresh else cfg["pages"]):
        try:
            page = list(posts(get(f"https://t.me/s/{name}" + (f"?before={before}" if before else ""))))
        except (urllib.error.URLError, TimeoutError) as e:
            print(name, "стоп:", e)
            break
        if not page:
            break
        seen.update({p["post"]: p for p in page})  # правка «продано» перезаписывает старую версию
        oldest = min(int(p["post"].split("/")[1]) for p in page)
        if oldest <= 1 or oldest == before:
            break
        before = oldest
        time.sleep(PAUSE)
    f.write_text("".join(json.dumps(p, ensure_ascii=False) + "\n" for p in seen.values()), "utf8")
    dates = sorted(p["date"] for p in seen.values() if p["date"])
    print(f"{name}: {len(seen)} постов, {dates[0][:10] if dates else '-'} … {dates[-1][:10] if dates else '-'}", flush=True)


if __name__ == "__main__":
    RAW.mkdir(parents=True, exist_ok=True)
    cfg = json.loads((ROOT / "channels.json").read_text("utf8"))
    with ThreadPoolExecutor(6) as ex:
        list(ex.map(lambda c: channel(c, "--fresh" in sys.argv), cfg))
