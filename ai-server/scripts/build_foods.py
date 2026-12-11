"""Convert the Indian Nutrient Databank (data/INDB.xlsx) into data/foods.json.

INDB: nutrient values for ~1,000 recipes commonly eaten in India, built from ICMR-NIN's
Indian Food Composition Tables. Source: github.com/lindsayjaacks/Indian-Nutrient-Databank-INDB-

Only the standard library is used, so this runs before any packages are installed:
    python scripts/build_foods.py
"""
import json
import sys
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "data" / "INDB.xlsx"
OUT = ROOT / "data" / "foods.json"
NS = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}


def read_rows(path: Path):
    z = zipfile.ZipFile(path)
    shared = [''.join(si.itertext()) for si in ET.fromstring(z.read("xl/sharedStrings.xml")).findall("m:si", NS)]
    sheet = ET.fromstring(z.read("xl/worksheets/sheet1.xml"))

    def col(ref: str) -> int:  # "AB12" -> 27
        n = 0
        for ch in ref:
            if not ch.isalpha():
                break
            n = n * 26 + ord(ch.upper()) - 64
        return n - 1

    for row in sheet.find("m:sheetData", NS).findall("m:row", NS):
        cells: dict[int, str | None] = {}
        for c in row.findall("m:c", NS):
            v = c.find("m:v", NS)
            if v is None:
                continue
            cells[col(c.get("r"))] = shared[int(v.text)] if c.get("t") == "s" else v.text
        width = max(cells) + 1 if cells else 0
        yield [cells.get(i) for i in range(width)]


def num(v) -> float | None:
    try:
        return float(v)
    except (TypeError, ValueError):
        return None


def main() -> None:
    rows = read_rows(SRC)
    header = next(rows)
    idx = {name: i for i, name in enumerate(header)}

    def get(r, key):
        i = idx[key]
        return r[i] if i < len(r) else None

    foods = []
    for r in rows:
        name, kcal = get(r, "food_name"), num(get(r, "energy_kcal"))
        if not name or kcal is None:
            continue
        # The serving's weight is not stored directly; per-serving kcal / per-100 g kcal gives it.
        serving_kcal = num(get(r, "unit_serving_energy_kcal"))
        serving_g = round(serving_kcal / kcal * 100) if serving_kcal and kcal > 0 else None
        foods.append({
            "code": get(r, "food_code"),
            "name": name.strip(),
            "per100g": {
                "kcal": round(kcal, 1),
                "proteinG": round(num(get(r, "protein_g")) or 0, 2),
                "carbsG": round(num(get(r, "carb_g")) or 0, 2),
                "fatG": round(num(get(r, "fat_g")) or 0, 2),
                "fiberG": round(num(get(r, "fibre_g")) or 0, 2),
            },
            "servingUnit": (get(r, "servings_unit") or "").strip() or None,
            "servingG": serving_g,
        })

    OUT.write_text(json.dumps({
        "source": "Indian Nutrient Databank (INDB), github.com/lindsayjaacks/Indian-Nutrient-Databank-INDB-",
        "foods": foods,
    }, ensure_ascii=False, indent=0), encoding="utf-8")
    print(f"{len(foods)} foods -> {OUT}", file=sys.stderr)


if __name__ == "__main__":
    main()
