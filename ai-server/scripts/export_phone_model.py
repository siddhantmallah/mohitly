"""Build the files the phone app needs to recognise dishes offline, with no server.

  .venv\\Scripts\\python scripts/export_phone_model.py

Writes to build/phone/, then copies what the app ships into mobile/:
  siglip_vision.onnx       the SigLIP image model (fp32), then
  siglip_vision_int8.onnx  the same model with 8-bit weights (what the app ships)
  dish_model.json          every dish (name, nutrition, portion) with its text embedding,
                           computed once here, so the phone never needs the text model
"""
import shutil
import json
import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
os.environ.setdefault("HF_HOME", str(ROOT / ".models"))
os.environ["HF_HUB_OFFLINE"] = "1"

import torch  # noqa: E402
from transformers import AutoModel, AutoProcessor  # noqa: E402

from app.foods import DISHES, NON_FOOD, nutrition_for  # noqa: E402

MODEL = "google/siglip-base-patch16-224"
OUT = ROOT / "build" / "phone"
MOBILE = ROOT.parent / "mobile"


class Vision(torch.nn.Module):
    def __init__(self, m):
        super().__init__()
        self.v = m.vision_model

    def forward(self, pixel_values):
        e = self.v(pixel_values=pixel_values).pooler_output
        return e / e.norm(dim=-1, keepdim=True)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    torch.set_grad_enabled(False)
    proc = AutoProcessor.from_pretrained(MODEL)
    m = AutoModel.from_pretrained(MODEL).eval()

    labels = [f"a photo of {d.prompt}." for d in DISHES] + [f"a photo of {n}." for n in NON_FOOD]
    tok = proc(text=labels, padding="max_length", return_tensors="pt")
    t = m.get_text_features(**tok)
    t = t if isinstance(t, torch.Tensor) else t.pooler_output
    t = t / t.norm(dim=-1, keepdim=True)
    dishes = [{
        "name": d.label,
        "code": d.food.code,
        "foodName": d.food.name,
        "per100g": d.food.per100g,
        "portionGrams": d.portion_g,
        "portionLabel": d.portion_label,
        "portionNote": d.portion_note,
        "unit": d.piece_unit,
        "suspect": d.suspect,
    } for d in DISHES]
    assert all(nutrition_for(d.food, 100)["kcal"] >= 0 for d in DISHES)
    (OUT / "dish_model.json").write_text(json.dumps({
        "model": MODEL,
        "logitScale": round(float(m.logit_scale.exp()), 4),
        "logitBias": round(float(m.logit_bias), 4),
        "dishes": dishes,
        "nonFood": NON_FOOD,
        # One row per dish, then one per non-food label. 4 decimals is plenty for a dot product.
        "embeddings": [[round(x, 4) for x in row] for row in t.tolist()],
    }, ensure_ascii=False), encoding="utf-8")

    onnx_path = OUT / "siglip_vision.onnx"
    torch.onnx.export(
        Vision(m), (torch.zeros(1, 3, 224, 224),), str(onnx_path),
        input_names=["pixel_values"], output_names=["embedding"],
        dynamic_axes={"pixel_values": {0: "n"}, "embedding": {0: "n"}}, opset_version=17, dynamo=False,
    )
    from onnxruntime.quantization import QuantType, quantize_dynamic
    quantize_dynamic(str(onnx_path), str(OUT / "siglip_vision_int8.onnx"), weight_type=QuantType.QInt8, per_channel=True)
    (MOBILE / "assets" / "models").mkdir(parents=True, exist_ok=True)
    shutil.copy(OUT / "siglip_vision_int8.onnx", MOBILE / "assets" / "models" / "siglip_vision_int8.onnx")
    shutil.copy(OUT / "dish_model.json", MOBILE / "src" / "data" / "dishModel.json")
    for f in sorted(OUT.iterdir()):
        print(f"{f.name}: {f.stat().st_size / 1e6:.1f} MB")


if __name__ == "__main__":
    main()
