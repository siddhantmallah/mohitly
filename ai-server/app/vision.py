"""Meal photo -> dishes, using two open models that run on this computer (no cloud AI).

1. OWLv2 (google/owlv2-base-patch16-ensemble) finds where food sits in the photo.
2. SigLIP (google/siglip-base-patch16-224) compares each region with the dish list in
   data/dishes.json and picks the closest match.
Nutrition then comes from INDB (see foods.py); the models never produce calorie numbers.
"""
from __future__ import annotations

import math
import os
import threading

import numpy as np

import torch
from PIL import Image
from transformers import AutoModel, AutoProcessor, Owlv2ForObjectDetection, Owlv2Processor

from .foods import DISHES, NON_FOOD, Dish, nutrition_for

SIGLIP_ID = "google/siglip-base-patch16-224"
OWL_ID = "google/owlv2-base-patch16-ensemble"

# Generic descriptions OWLv2 looks for; SigLIP names the dish afterwards.
FIND_QUERIES = [
    "a bowl of curry", "a bowl of lentil soup", "a pile of cooked rice", "a round flatbread",
    "a bowl of yogurt", "a bowl of salad", "a fried snack", "an Indian sweet", "a cup of tea",
    "a glass of drink", "a serving of food", "a sandwich", "a plate of noodles",
]
FIND_THRESHOLD = 0.12
MIN_AREA, MAX_AREA = 0.012, 0.6  # share of the photo a single dish can cover


class MealVision:
    def __init__(self) -> None:
        torch.set_grad_enabled(False)
        # Hyper-threads help a little with these models (about 7% on a 6-core i5).
        torch.set_num_threads(os.cpu_count() or 4)
        self.lock = threading.Lock()
        self.sig_proc = AutoProcessor.from_pretrained(SIGLIP_ID)
        self.sig = AutoModel.from_pretrained(SIGLIP_ID).eval()
        self.owl_proc = Owlv2Processor.from_pretrained(OWL_ID)
        self.owl = Owlv2ForObjectDetection.from_pretrained(OWL_ID).eval()

        # Text side of SigLIP is fixed, so embed the dish list once.
        labels = [f"a photo of {d.prompt}." for d in DISHES] + [f"a photo of {n}." for n in NON_FOOD]
        tok = self.sig_proc(text=labels, padding="max_length", return_tensors="pt")
        t = _tensor(self.sig.get_text_features(**tok))
        self.text = t / t.norm(dim=-1, keepdim=True)
        self.n_food = len(DISHES)

    # ---- models ---------------------------------------------------------------------------

    def _classify(self, crops: list[Image.Image]) -> torch.Tensor:
        """Softmax over the dish list (plus non-food labels) for each crop."""
        px = self.sig_proc(images=crops, return_tensors="pt")
        v = _tensor(self.sig.get_image_features(**px))
        v = v / v.norm(dim=-1, keepdim=True)
        logits = v @ self.text.T * self.sig.logit_scale.exp() + self.sig.logit_bias
        return logits.softmax(dim=-1)

    def _find(self, img: Image.Image) -> list[tuple[float, list[float]]]:
        inputs = self.owl_proc(text=[FIND_QUERIES], images=img, return_tensors="pt")
        out = self.owl(**inputs)
        # OWLv2 pads the photo to a square, so boxes come back in a side x side frame.
        side = max(img.size)
        res = self.owl_proc.post_process_grounded_object_detection(
            outputs=out, threshold=FIND_THRESHOLD, target_sizes=torch.tensor([[side, side]])
        )[0]
        return [(float(s), [float(v) for v in b]) for s, b in zip(res["scores"], res["boxes"])]

    # ---- pipeline -------------------------------------------------------------------------

    def analyze(self, img: Image.Image) -> dict:
        img = img.convert("RGB")
        W, H = img.size
        with self.lock:
            boxes = _clean_boxes(self._find(img), W, H)
            crops = [_crop(img, b) for b in boxes]
            probs = self._classify(crops + [img])

        whole = probs[-1]
        found: list[dict] = []
        for box, p in zip(boxes, probs[:-1]):
            top = int(p.argmax())
            if top >= self.n_food:  # water, empty plate, spoon...
                continue
            found.append({"box": box, "p": p[: self.n_food] / p[: self.n_food].sum()})

        # Food cut off by a corner of the photo is nearly always the next person's plate.
        found = [f for f in found if not (_edges_touched(f["box"], W, H) >= 2 and float(f["p"].max()) < 0.9)]
        found = _merge_same_dish(found)

        if not found:  # nothing localised: fall back to the photo as a whole
            if int(whole.argmax()) >= self.n_food:
                return {"isFood": False, "image": {"width": W, "height": H}, "items": [], "totals": _totals([]), "hiddenCalorieNotes": []}
            found = [{"box": [0, 0, W, H], "p": whole[: self.n_food] / whole[: self.n_food].sum(), "n": 1}]

        items = [_item(f["p"], f["box"], f["n"]) for f in found]
        items.sort(key=lambda i: -i["kcal"])
        notes = [
            f"INDB's figure for {i['name'].lower()} counts all the frying oil as eaten, so it may read high."
            for i in items if i["suspect"]
        ]
        for i in items:
            del i["suspect"]
        return {
            "isFood": True,
            "image": {"width": W, "height": H},
            "items": items,
            "totals": _totals(items),
            "hiddenCalorieNotes": notes,
            "model": f"{OWL_ID} + {SIGLIP_ID} (on this computer)",
        }


# ---- helpers --------------------------------------------------------------------------------

def _tensor(out) -> torch.Tensor:
    """Newer transformers return an output object from get_*_features; older ones a tensor."""
    return out if isinstance(out, torch.Tensor) else out.pooler_output


def _area(b): return max(0.0, b[2] - b[0]) * max(0.0, b[3] - b[1])


def _iou(a, b):
    ix = max(0.0, min(a[2], b[2]) - max(a[0], b[0]))
    iy = max(0.0, min(a[3], b[3]) - max(a[1], b[1]))
    inter = ix * iy
    return inter / (_area(a) + _area(b) - inter + 1e-9)


def _covered(inner, outer):
    """Share of `inner` that lies inside `outer`."""
    ix = max(0.0, min(inner[2], outer[2]) - max(inner[0], outer[0]))
    iy = max(0.0, min(inner[3], outer[3]) - max(inner[1], outer[1]))
    return ix * iy / (_area(inner) + 1e-9)


def _clean_boxes(dets, W, H):
    total = W * H
    dets = [(s, [max(0, b[0]), max(0, b[1]), min(W, b[2]), min(H, b[3])]) for s, b in dets]
    dets = [(s, b) for s, b in dets if MIN_AREA <= _area(b) / total <= MAX_AREA]
    dets.sort(key=lambda x: -x[0])
    kept: list[list[float]] = []
    for _, b in dets:  # non-maximum suppression across all queries
        if all(_iou(b, k) < 0.45 for k in kept):
            kept.append(b)
    # A box that wraps two or more others (e.g. "the whole thali") is not a dish.
    return [b for b in kept if sum(_covered(o, b) > 0.85 for o in kept if o is not b) < 2]


def _edges_touched(b, W, H, tol=4):
    return (b[0] <= tol) + (b[1] <= tol) + (b[2] >= W - tol) + (b[3] >= H - tol)


def _crop(img, b, pad=0.08):
    W, H = img.size
    w, h = b[2] - b[0], b[3] - b[1]
    return img.crop((max(0, b[0] - w * pad), max(0, b[1] - h * pad), min(W, b[2] + w * pad), min(H, b[3] + h * pad)))


def _merge_same_dish(found):
    """Overlapping boxes showing the same dish become one item. For countable dishes (rotis in a
    stack, idlis side by side) the number of boxes in the group is kept as the piece count."""
    groups: list[list[dict]] = []
    for f in found:
        top = int(f["p"].argmax())
        touching = [g for g in groups if int(g[0]["p"].argmax()) == top and any(_overlaps(f["box"], o["box"]) for o in g)]
        merged = [f] + [o for g in touching for o in g]
        groups = [g for g in groups if g not in touching] + [merged]
    out = []
    for g in groups:
        boxes = [o["box"] for o in g]
        out.append({
            "box": [min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes)],
            "p": sum(o["p"] for o in g) / len(g),
            "n": _piece_count(boxes),
        })
    return out


def _piece_count(boxes) -> int:
    """Pieces in a group of overlapping boxes, judged by how much ground the group covers compared
    with its largest box (one piece). The detector often boxes parts of the same piece, so the raw
    box count overstates it."""
    if len(boxes) == 1:
        return 1
    x0, y0 = min(b[0] for b in boxes), min(b[1] for b in boxes)
    x1, y1 = max(b[2] for b in boxes), max(b[3] for b in boxes)
    step = max(1.0, max(x1 - x0, y1 - y0) / 200)  # rasterise on a ~200 px grid
    mask = np.zeros((int((y1 - y0) / step) + 1, int((x1 - x0) / step) + 1), dtype=bool)
    for b in boxes:
        mask[int((b[1] - y0) / step):int((b[3] - y0) / step), int((b[0] - x0) / step):int((b[2] - x0) / step)] = True
    union = mask.sum() * step * step
    largest = max(_area(b) for b in boxes)
    return max(1, min(len(boxes), math.ceil(union / largest - 0.35)))


def _overlaps(a, b):
    return _iou(a, b) > 0.05 or _covered(a, b) > 0.3 or _covered(b, a) > 0.3


def _option(d: Dish) -> dict:
    return {
        "name": d.label,
        "code": d.food.code,
        "per100g": d.food.per100g,
        "portionGrams": d.portion_g,
        "portionLabel": d.portion_label,
        "pieceGrams": d.portion_g if d.piece_unit else None,
        "unit": d.piece_unit,
    }


def _item(p: torch.Tensor, box, n: int = 1) -> dict:
    order = p.argsort(descending=True).tolist()
    d = DISHES[order[0]]
    count = n if d.piece_unit else 1  # a curry seen in two boxes is still one serving
    grams = d.portion_g * count
    label = f"{count} {d.piece_unit}" if d.piece_unit else d.portion_label
    likely = [DISHES[i] for i in order[1:4] if float(p[i]) >= 0.05]  # worth naming as "could be"
    swaps = [DISHES[i] for i in order[1:4]]  # always offer three swaps, even when the model is sure
    return {
        "name": d.label,
        "cuisine": "Indian",
        "confidence": round(float(p[order[0]]), 3),
        "portionGrams": grams,
        "portionLabel": label,
        "pieceGrams": d.portion_g if d.piece_unit else None,
        "unit": d.piece_unit,
        "portionReasoning": f"{d.portion_note} Nutrition from INDB: {d.food.name}.",
        "nutritionSource": "database",
        "foodCode": d.food.code,
        "per100g": d.food.per100g,
        **nutrition_for(d.food, grams),
        "box": {"x": round(box[0]), "y": round(box[1]), "width": round(box[2] - box[0]), "height": round(box[3] - box[1])},
        "alternatives": [a.label for a in likely],
        "options": [_option(a) for a in swaps],
        "suspect": d.suspect,
    }


def _totals(items):
    return {k: round(sum(i[k] for i in items), 1) for k in ("kcal", "proteinG", "carbsG", "fatG", "fiberG")}
