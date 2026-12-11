"""Nutrition data: the Indian Nutrient Databank (INDB) table and the dishes the photo model knows."""
from __future__ import annotations

import json
import re
from dataclasses import dataclass, replace
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "data"

# A serving INDB gives outside this range is not one helping (e.g. a whole tandoori chicken);
# such dishes start at 100 g instead.
MIN_SERVING_G, MAX_SERVING_G = 15, 600

# Servings measured in containers or spoons, as opposed to pieces you can count (chapati, idli, samosa).
_NOT_COUNTABLE = re.compile(r"bowl|plate|glass|cup|spoon|dish|jar|katori|basket|mould|box|\bml\b|\bgm?\b", re.I)


def piece_unit(label: str) -> str | None:
    return label[2:] if label.startswith("1 ") and not _NOT_COUNTABLE.search(label) else None


@dataclass(frozen=True)
class Food:
    code: str
    name: str
    per100g: dict
    serving_unit: str | None
    serving_g: int | None


@dataclass(frozen=True)
class Dish:
    label: str
    prompt: str
    food: Food
    suspect: bool
    portion_g: float
    portion_label: str
    portion_note: str
    piece_unit: str | None  # e.g. "chapati" when the serving is one countable piece


def _load_foods() -> dict[str, Food]:
    raw = json.loads((DATA / "foods.json").read_text(encoding="utf-8"))["foods"]
    return {
        f["code"]: Food(f["code"], f["name"], f["per100g"], f.get("servingUnit"), f.get("servingG"))
        for f in raw
    }


FOODS = _load_foods()


def default_portion(food: Food, override: dict | None) -> tuple[float, str, str]:
    """Starting portion for a dish: an explicit override, else INDB's standard serving, else 100 g."""
    if override:
        return float(override["grams"]), override["label"], f"Starts at {override['label']} (about {override['grams']} g)."
    g, unit = food.serving_g, food.serving_unit
    if g and unit and MIN_SERVING_G <= g <= MAX_SERVING_G:
        return float(g), f"1 {unit}", f"INDB standard serving: 1 {unit} = {g} g."
    return 100.0, "100 g", "No usable standard serving in INDB, so this starts at 100 g."


def _load_dishes() -> tuple[list[Dish], list[str]]:
    raw = json.loads((DATA / "dishes.json").read_text(encoding="utf-8"))
    dishes = []
    for d in raw["dishes"]:
        food = FOODS[d["code"]]
        if d.get("per100g"):  # INDB's recipe counts all frying oil as eaten: use typical values instead
            food = replace(food, per100g={**food.per100g, **d["per100g"]})
        grams, label, note = default_portion(food, d.get("portion"))
        dishes.append(Dish(d["label"], d["prompt"], food, bool(d.get("suspect")), grams, label, note, piece_unit(label)))
    return dishes, raw["nonFood"]


DISHES, NON_FOOD = _load_dishes()


def nutrition_for(food: Food, grams: float) -> dict:
    f = grams / 100
    p = food.per100g
    return {
        "kcal": round(p["kcal"] * f),
        "proteinG": round(p["proteinG"] * f, 1),
        "carbsG": round(p["carbsG"] * f, 1),
        "fatG": round(p["fatG"] * f, 1),
        "fiberG": round(p["fiberG"] * f, 1),
    }


def food_json(food: Food) -> dict:
    grams, label, _ = default_portion(food, None)
    return {
        "code": food.code,
        "name": food.name,
        "per100g": food.per100g,
        "servingUnit": food.serving_unit,
        "servingG": food.serving_g,
        "defaultGrams": grams,
        "defaultLabel": label,
    }


_WORD = re.compile(r"[a-z0-9]+")


def search(query: str, limit: int = 20) -> list[dict]:
    """Find INDB foods whose name (English or Hindi transliteration) contains every word typed."""
    words = _WORD.findall(query.lower())
    if not words:
        return []
    scored = []
    for food in FOODS.values():
        name = food.name.lower()
        tokens = _WORD.findall(name)
        if not all(any(t.startswith(w) for t in tokens) for w in words):
            continue
        # Prefer names that start with the query, then shorter (plainer) names.
        score = (0 if name.startswith(words[0]) else 1, len(name))
        scored.append((score, food))
    scored.sort(key=lambda x: x[0])
    return [food_json(f) for _, f in scored[:limit]]
