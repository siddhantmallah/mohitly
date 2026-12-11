"""Run the food models on one photo and print what they find:  python scripts/try_photo.py path\\to\\meal.jpg"""
import json, os, sys, time
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
os.environ.setdefault("HF_HOME", str(ROOT / ".models"))
os.environ.setdefault("HF_HUB_OFFLINE", "1")
from PIL import Image
from app.vision import MealVision

t = time.time(); v = MealVision(); print(f"models loaded in {time.time()-t:.1f}s")
img = Image.open(sys.argv[1])
t = time.time(); r = v.analyze(img); print(f"analysed in {time.time()-t:.1f}s")
for i in r["items"]:
    b = i["box"]
    print(f"{i['name']:<28} {i['confidence']:.2f}  {i['portionLabel']:<14} {i['portionGrams']:>5.0f} g {i['kcal']:>5} kcal  box=({b['x']},{b['y']},{b['width']}x{b['height']})  alt={i['alternatives']}")
print("total", r["totals"]); print(r["hiddenCalorieNotes"])
if len(sys.argv) > 2: Path(sys.argv[2]).write_text(json.dumps(r, indent=1))
