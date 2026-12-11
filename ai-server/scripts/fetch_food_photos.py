"""Fetch freely licensed photos of common Indian dishes from Wikimedia Commons for the app.

For each dish we take the lead photo of its Wikipedia article (or a named Commons file), keep it only
if Commons hosts it under a free licence (CC0, public domain, CC BY, CC BY-SA), crop it square,
and save a small WebP into mobile/assets/food/. It also writes mobile/src/data/foodPhotos.ts with
the bundled-image map, name aliases and the credit line each licence asks for.

Run: .venv/Scripts/python scripts/fetch_food_photos.py   (then review build/food_sheet.jpg)
"""
from __future__ import annotations

import io
import json
import re
import sys
import time
import urllib.parse
import urllib.error
import urllib.request
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "mobile" / "assets" / "food"
TS = ROOT / "mobile" / "src" / "data" / "foodPhotos.ts"
SHEET = ROOT / "ai-server" / "build" / "food_sheet.jpg"
UA = "MohitlyFoodPhotos/1.0 (offline nutrition app; one-time fetch of freely licensed images)"
SIZE = 256

# key: (Wikipedia article or "File:..." on Commons, aliases matched against food names)
DISHES: dict[str, tuple[str, str]] = {
    "roti": ("Chapati", r"\b(roti|chapati|phulka)\b"),
    "paratha": ("Paratha", r"\b(paratha|parantha)\b"),
    "aloo paratha": ("File:Aloo Paratha (Indian Potato Flatbread).jpg", r"aloo paratha"),
    "naan": ("Naan", r"\b(naan|kulcha)\b"),
    "poori": ("Puri (food)", r"\b(poori|puri)\b(?! bhaji)"),
    "bhatura": ("Chole bhature", r"\b(bhatura|bhature|chole bhature)\b"),
    "makki ki roti": ("Makki di roti", r"makki"),
    "thepla": ("Thepla", r"\bthepla\b"),
    "rice": ("Cooked rice", r"^(plain |steamed |boiled )?rice\b|\bplain rice\b"),
    "jeera rice": ("Jeera rice", r"jeera rice"),
    "pulao": ("Pilaf", r"\b(pulao|pulav|pilaf)\b"),
    "veg biryani": ("Biryani", r"\bbiryani\b"),
    "mutton biryani": ("Hyderabadi biryani", r"(mutton|chicken|hyderabadi) biryani"),
    "lemon rice": ("Lemon rice", r"lemon rice"),
    "curd rice": ("Curd rice", r"curd rice|thayir sadam"),
    "khichdi": ("Khichdi", r"\bkhichdi|khichri\b"),
    "dal makhani": ("Dal makhani", r"dal makhani|maa ki dal"),
    "dal": ("Dal", r"\b(dal|daal|dhal|tadka|tarka)\b"),
    "rajma": ("Rajma", r"\brajma\b"),
    "chole": ("Chana masala", r"\b(chole|chana masala|chhole)\b"),
    "sambar": ("Sambar (dish)", r"\bsambar|sambhar\b"),
    "rasam": ("Rasam", r"\brasam\b"),
    "kadhi": ("Kadhi", r"\bkadhi\b"),
    "aloo gobi": ("Aloo gobi", r"aloo gobi|gobi"),
    "aloo matar": ("Aloo matar", r"aloo matar|matar aloo"),
    "bhindi": ("Bhindi masala", r"\bbhindi|okra\b"),
    "baingan bharta": ("Baingan bharta", r"baingan|bharta|brinjal"),
    "dum aloo": ("Dum aloo", r"dum aloo"),
    "aloo sabzi": ("Aloo ki sabzi", r"\baloo\b|potato"),
    "malai kofta": ("Malai kofta", r"kofta"),
    "palak paneer": ("Palak paneer", r"palak paneer|saag paneer"),
    "matar paneer": ("Mattar paneer", r"matar paneer|mutter paneer"),
    "paneer butter masala": ("Paneer makhani", r"paneer (butter masala|makhani)|shahi paneer|kadhai paneer|paneer curry"),
    "paneer tikka": ("Paneer tikka", r"paneer tikka|chilli paneer"),
    "paneer": ("Paneer", r"\bpaneer\b"),
    "chicken curry": ("Chicken curry", r"chicken (curry|korma|masala)|curry chicken"),
    "butter chicken": ("Butter chicken", r"butter chicken|murgh makhani"),
    "tandoori chicken": ("Tandoori chicken", r"tandoori|chicken tikka"),
    "chilli chicken": ("Chilli chicken", r"chilli chicken|chili chicken"),
    "chicken": ("File:Grilled chicken breast.jpg", r"\bchicken\b"),
    "mutton curry": ("Rogan josh", r"mutton|lamb curry|rogan josh|goat curry"),
    "keema": ("Keema", r"\bkeema|kheema\b"),
    "fish curry": ("Fish curry", r"fish curry|machh|meen curry"),
    "fried fish": ("Fish fry", r"fish fry|fried fish|\bfish\b"),
    "egg curry": ("Egg curry", r"egg curry|anda curry"),
    "omelette": ("Omelette", r"omelet|omelette|anda"),
    "egg bhurji": ("Anda bhurji", r"bhurji|scrambled"),
    "boiled egg": ("Boiled egg", r"boiled egg|\beggs?\b"),
    "idli": ("Idli", r"\bidli\b"),
    "dosa": ("Dosa (food)", r"\bdosa\b"),
    "masala dosa": ("Masala dosa", r"masala dosa"),
    "uttapam": ("Uttapam", r"uttapam|uthappam"),
    "medu vada": ("Medu vada", r"medu vada|vada\b"),
    "appam": ("Appam", r"\bappam\b"),
    "upma": ("Upma", r"\bupma\b"),
    "poha": ("Poha (rice)", r"\bpoha\b|aval|chivda"),
    "besan cheela": ("Chilla (food)", r"chee?la|chilla|pesarattu"),
    "dhokla": ("Dhokla", r"dhokla|khaman"),
    "samosa": ("Samosa", r"samosa"),
    "pakora": ("Pakora", r"pakora|pakoda|bhaji\b|bhajji"),
    "kachori": ("Kachori", r"kachori"),
    "pav bhaji": ("Pav bhaji", r"pav bhaji"),
    "vada pav": ("Vada pav", r"vada pav"),
    "bhel puri": ("Bhelpuri", r"bhel"),
    "pani puri": ("Panipuri", r"pani ?puri|golgappa|puchka"),
    "dahi vada": ("Dahi vada", r"dahi (vada|bhalla)"),
    "sandwich": ("Sandwich", r"sandwich"),
    "pizza": ("Pizza", r"pizza"),
    "chowmein": ("Chow mein", r"chow ?mein|noodles|hakka|maggi"),
    "momo": ("Momo (food)", r"\bmomos?\b"),
    "curd": ("Dahi (curd)", r"\b(dahi|curd|yogurt|yoghurt)\b"),
    "raita": ("Raita", r"raita"),
    "salad": ("Salad", r"salad|kachumber"),
    "sprouts": ("Sprouting", r"sprouts?"),
    "fruit salad": ("Fruit salad", r"fruit salad|fruit chaat"),
    "chutney": ("Chutney", r"chutney"),
    "pickle": ("South Asian pickle", r"pickle|achaar|achar"),
    "kheer": ("Kheer", r"kheer|payasam|seviyan"),
    "gajar halwa": ("Gajar ka halwa", r"gajar|carrot halwa"),
    "halwa": ("Halva", r"halwa|sheera"),
    "gulab jamun": ("Gulab jamun", r"gulab jamun"),
    "rasgulla": ("Rasgulla", r"rasgull?a|rosogolla"),
    "ladoo": ("Laddu", r"ladd?oo|laddu"),
    "jalebi": ("Jalebi", r"jalebi"),
    "barfi": ("Barfi", r"barfi|burfi"),
    "masala chai": ("Masala chai", r"\b(chai|tea|kadak)\b"),
    "coffee": ("Indian filter coffee", r"coffee"),
    "lassi": ("Lassi", r"lassi"),
    "chaas": ("Chaas", r"chaas|buttermilk|chhachh"),
    "milk": ("Milk", r"\bmilk\b"),
    "banana": ("Banana", r"banana"),
    "apple": ("Apple", r"\bapple\b"),
    "mango": ("Mango", r"mango"),
    "orange": ("Orange (fruit)", r"\borange|mosambi|kinnow\b"),
    "papaya": ("Papaya", r"papaya"),
    "watermelon": ("Watermelon", r"watermelon"),
    "grapes": ("Grape", r"grapes?"),
    "guava": ("Guava", r"guava|amrood"),
    "pomegranate": ("Pomegranate", r"pomegranate|anar"),
    "almonds": ("Almond", r"almond|badam"),
    "peanuts": ("Peanut", r"peanut|moongphali"),
    "makhana": ("Euryale ferox", r"makhana|fox nut|lotus seed"),
    "oats": ("Oatmeal", r"\boats|oatmeal|porridge|dalia\b"),
    "bread": ("Bread", r"\bbread|toast\b"),
    "biscuit": ("Biscuit", r"biscuit|cookie|rusk"),
    "whey": ("Protein shake", r"whey|protein shake"),
    "soya chunks": ("Textured vegetable protein", r"soya|soy chunks|nutrela"),
    "tofu": ("Tofu", r"\btofu\b"),
}

# Reviewed on the contact sheet and rejected: the lead photo shows raw ingredients, a plant, a drawing
# or the wrong dish. These fall back to an icon in the app.
REJECTED = {"dal", "keema", "egg curry", "poha", "papaya", "peanuts", "makhana", "whey", "soya chunks", "jeera rice", "halwa"}

LICENCE_OK = re.compile(r"^(cc0|public domain|pd|cc[- ]by(-sa)?( \d\.\d)?|cc by(-sa)? \d)", re.I)


def get(url: str) -> bytes:
    """GET with a polite retry: Wikimedia answers 429 when asked too quickly."""
    for attempt in range(6):
        req = urllib.request.Request(url, headers={"User-Agent": UA})
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code != 429 or attempt == 5:
                raise
            wait = int(e.headers.get("Retry-After") or 0) or 5 * (attempt + 1)
            time.sleep(min(wait, 60))
    raise RuntimeError("unreachable")


def api(base: str, **params: str) -> dict:
    params.update(format="json", formatversion="2")
    return json.loads(get(f"{base}?{urllib.parse.urlencode(params)}"))


def lead_file(title: str) -> str | None:
    if title.startswith("File:"):
        return title
    d = api("https://en.wikipedia.org/w/api.php", action="query", prop="pageimages", piprop="name", titles=title, redirects="1")
    page = d["query"]["pages"][0]
    name = page.get("pageimage")
    return f"File:{name}" if name else None


def file_info(file: str) -> dict | None:
    d = api("https://commons.wikimedia.org/w/api.php", action="query", prop="imageinfo", titles=file,
            iiprop="url|extmetadata", iiurlwidth="400")
    page = d["query"]["pages"][0]
    if page.get("missing") or "imageinfo" not in page:
        return None  # not on Commons: likely a non-free local file, skip
    ii = page["imageinfo"][0]
    meta = ii.get("extmetadata", {})
    lic = re.sub(r"<[^>]+>", "", meta.get("LicenseShortName", {}).get("value", "")).strip()
    author = re.sub(r"<[^>]+>", "", meta.get("Artist", {}).get("value", "")).strip() or "Unknown"
    return {"thumb": ii.get("thumburl") or ii["url"], "page": ii["descriptionurl"], "license": lic, "author": author[:80]}


def square(img: Image.Image) -> Image.Image:
    w, h = img.size
    s = min(w, h)
    img = img.crop(((w - s) // 2, (h - s) // 2, (w - s) // 2 + s, (h - s) // 2 + s))
    return img.resize((SIZE, SIZE), Image.LANCZOS)


def slug(k: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", k.lower()).strip("-")


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    only = set(sys.argv[1:])
    credits_path = OUT / "credits.json"
    credits: dict[str, dict] = json.loads(credits_path.read_text("utf8")) if credits_path.exists() else {}
    for key, (title, _) in DISHES.items():
        if (only and key not in only) or key in REJECTED:
            continue
        if not only and key in credits and (OUT / f"{slug(key)}.webp").exists():
            continue
        try:
            f = lead_file(title)
            info = file_info(f) if f else None
            if not info:
                print(f"skip  {key}: no Commons image for {title}")
                continue
            if not LICENCE_OK.match(info["license"]):
                print(f"skip  {key}: licence {info['license']!r}")
                continue
            img = Image.open(io.BytesIO(get(info["thumb"]))).convert("RGB")
            square(img).save(OUT / f"{slug(key)}.webp", "WEBP", quality=74, method=6)
            credits[key] = {"title": f.removeprefix("File:"), "author": info["author"], "license": info["license"], "url": info["page"]}
            print(f"ok    {key}: {info['license']} · {f}")
        except Exception as e:  # noqa: BLE001 - one bad dish shouldn't stop the run
            print(f"error {key}: {e}")
        time.sleep(2.5)
    credits = {k: v for k, v in credits.items() if k in DISHES and (OUT / f"{slug(k)}.webp").exists()}
    credits_path.write_text(json.dumps(credits, indent=1, ensure_ascii=False), "utf8")
    write_ts(credits)
    contact_sheet(credits)


def write_ts(credits: dict[str, dict]) -> None:
    keys = [k for k in DISHES if k in credits]
    lines = [
        "// Generated by ai-server/scripts/fetch_food_photos.py. Do not edit by hand.",
        "// Photos: Wikimedia Commons, each under the free licence named in PHOTO_CREDITS.",
        "",
        "export type PhotoCredit = { title: string; author: string; license: string; url: string };",
        "",
        "export const FOOD_PHOTOS: Record<string, number> = {",
        *[f"  {json.dumps(k)}: require('../../assets/food/{slug(k)}.webp')," for k in keys],
        "};",
        "",
        "/** Food names are matched in this order; more specific dishes come first. */",
        "export const FOOD_ALIASES: [RegExp, string][] = [",
        *[f"  [/{DISHES[k][1]}/i, {json.dumps(k)}]," for k in keys],
        "];",
        "",
        "export const PHOTO_CREDITS: Record<string, PhotoCredit> = " + json.dumps({k: credits[k] for k in keys}, indent=2, ensure_ascii=False) + ";",
        "",
    ]
    TS.write_text("\n".join(lines), "utf8")
    print(f"wrote {TS.relative_to(ROOT)} with {len(keys)} photos")


def contact_sheet(credits: dict[str, dict]) -> None:
    keys = [k for k in DISHES if k in credits]
    cols, cell = 10, 128
    rows = (len(keys) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * cell, rows * (cell + 16)), "white")
    d = ImageDraw.Draw(sheet)
    for i, k in enumerate(keys):
        im = Image.open(OUT / f"{slug(k)}.webp").resize((cell, cell))
        x, y = (i % cols) * cell, (i // cols) * (cell + 16)
        sheet.paste(im, (x, y))
        d.text((x + 3, y + cell + 2), k[:20], fill="black")
    SHEET.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(SHEET, quality=80)
    print(f"contact sheet: {SHEET}")


if __name__ == "__main__":
    main()
