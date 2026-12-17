"""Build the food list bundled into the app (mobile/src/data/foods.json), so food search works offline.

Sources:
  * INDB: ~1,000 cooked Indian dishes (data/foods.json, from scripts/build_foods.py).
  * USDA FoodData Central SR Legacy (public domain): proteins and basic foods INDB lacks.
    Extracted CSVs in data/usda/.

    python scripts/build_app_foods.py
"""
import csv
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
USDA = ROOT / "data" / "usda"
OUT = ROOT.parent / "mobile" / "src" / "data" / "foods.json"

# (category, friendly name with Hindi names, exact USDA description, serving label, serving grams)
# Serving sizes are common household measures.
USDA_PICKS = [
    ("Proteins", "Egg, boiled (anda)", "Egg, whole, cooked, hard-boiled", "1 egg", 50),
    ("Proteins", "Egg, raw", "Egg, whole, raw, fresh", "1 egg", 50),
    ("Proteins", "Egg white", "Egg, white, raw, fresh", "1 egg white", 33),
    ("Proteins", "Egg yolk", "Egg, yolk, raw, fresh", "1 yolk", 17),
    ("Proteins", "Omelette, plain", "Egg, whole, cooked, omelet", "2-egg omelette", 120),
    ("Proteins", "Chicken breast, cooked", "Chicken, broilers or fryers, breast, meat only, cooked, roasted", "100 g", 100),
    ("Proteins", "Chicken breast, raw", "Chicken, broiler or fryers, breast, skinless, boneless, meat only, raw", "100 g", 100),
    ("Proteins", "Chicken thigh, cooked", "Chicken, broilers or fryers, thigh, meat only, cooked, roasted", "100 g", 100),
    ("Proteins", "Chicken leg (drumstick), cooked", "Chicken, broilers or fryers, dark meat, drumstick, meat only, cooked, roasted", "1 drumstick", 75),
    ("Proteins", "Chicken, cooked (mixed)", "Chicken, broilers or fryers, meat only, cooked, roasted", "100 g", 100),
    ("Proteins", "Mutton (goat meat), cooked", "Game meat, goat, cooked, roasted", "100 g", 100),
    ("Proteins", "Lamb mince (keema), cooked", "Lamb, ground, cooked, broiled", "100 g", 100),
    ("Proteins", "Fish, rohu/carp, cooked", "Fish, carp, cooked, dry heat", "1 piece", 100),
    ("Proteins", "Fish, pomfret/pompano, cooked", "Fish, pompano, florida, cooked, dry heat", "1 piece", 100),
    ("Proteins", "Fish, mackerel (bangda), cooked", "Fish, mackerel, Atlantic, cooked, dry heat", "1 piece", 100),
    ("Proteins", "Fish, salmon, cooked", "Fish, salmon, Atlantic, farmed, cooked, dry heat", "100 g", 100),
    ("Proteins", "Fish, tilapia, cooked", "Fish, tilapia, cooked, dry heat", "100 g", 100),
    ("Proteins", "Tuna, canned in water", "Fish, tuna, light, canned in water, drained solids (Includes foods for USDA's Food Distribution Program)", "1 small can", 85),
    ("Proteins", "Prawns (jhinga), cooked", "Crustaceans, shrimp, mixed species, cooked, moist heat (may contain additives to retain moisture)", "100 g", 100),
    ("Proteins", "Tofu, firm", "Tofu, raw, firm, prepared with calcium sulfate", "100 g", 100),
    ("Proteins", "Soya chunks, dry (defatted soy)", "Soy flour, defatted", "1 katori dry", 30),
    ("Proteins", "Whey protein, isolate", "Beverages, Whey protein powder isolate", "1 scoop", 30),
    ("Proteins", "Whey protein (concentrate)", "Beverages, Protein powder whey based", "1 scoop", 30),
    ("Proteins", "Soy protein powder", "Beverages, Protein powder soy based", "1 scoop", 30),
    ("Proteins", "Edamame", "Edamame, frozen, prepared", "1 katori", 100),

    ("Dairy", "Milk, full cream (doodh)", "Milk, whole, 3.25% milkfat, with added vitamin D", "1 glass", 250),
    ("Dairy", "Milk, toned (2%)", "Milk, reduced fat, fluid, 2% milkfat, with added vitamin A and vitamin D", "1 glass", 250),
    ("Dairy", "Milk, skimmed", "Milk, nonfat, fluid, with added vitamin A and vitamin D (fat free or skim)", "1 glass", 250),
    ("Dairy", "Curd / dahi (whole milk)", "Yogurt, plain, whole milk", "1 katori", 150),
    ("Dairy", "Greek yogurt, low fat", "Yogurt, Greek, plain, lowfat", "1 katori", 150),
    ("Dairy", "Buttermilk, cultured (undiluted)", "Milk, buttermilk, fluid, whole", "1 glass", 250),
    ("Dairy", "Cottage cheese, low fat", "Cheese, cottage, lowfat, 2% milkfat", "100 g", 100),
    ("Dairy", "Cheese slice (cheddar)", "Cheese, cheddar, sharp, sliced", "1 slice", 20),
    ("Dairy", "Mozzarella", "Cheese, mozzarella, part skim milk", "30 g", 30),
    ("Dairy", "Cream cheese", "Cheese, cream", "1 tbsp", 15),
    ("Dairy", "Fresh cream (malai)", "Cream, fluid, heavy whipping", "1 tbsp", 15),
    ("Dairy", "Soy milk", "Soymilk, original and vanilla, unfortified", "1 glass", 250),
    ("Dairy", "Ice cream, vanilla", "Ice creams, vanilla", "1 scoop", 65),

    ("Dals & pulses", "Moong (green gram), boiled", "Mung beans, mature seeds, cooked, boiled, without salt", "1 katori", 150),
    ("Dals & pulses", "Moong sprouts", "Mung beans, mature seeds, sprouted, raw", "1 katori", 100),
    ("Dals & pulses", "Chana / chole (chickpeas), boiled", "Chickpeas (garbanzo beans, bengal gram), mature seeds, cooked, boiled, without salt", "1 katori", 150),
    ("Dals & pulses", "Rajma (kidney beans), boiled", "Beans, kidney, red, mature seeds, cooked, boiled, without salt", "1 katori", 150),
    ("Dals & pulses", "Masoor (lentils), boiled", "Lentils, mature seeds, cooked, boiled, without salt", "1 katori", 150),
    ("Dals & pulses", "Moong dal, raw", "Mung beans, mature seeds, raw", "30 g", 30),
    ("Dals & pulses", "Chana, raw", "Chickpeas (garbanzo beans, bengal gram), mature seeds, raw", "30 g", 30),
    ("Dals & pulses", "Masoor dal, raw", "Lentils, raw", "30 g", 30),
    ("Dals & pulses", "Besan (gram flour)", "Chickpea flour (besan)", "2 tbsp", 20),

    ("Grains", "White rice, cooked (chawal)", "Rice, white, long-grain, regular, enriched, cooked", "1 katori", 150),
    ("Grains", "Brown rice, cooked", "Rice, brown, long-grain, cooked (Includes foods for USDA's Food Distribution Program)", "1 katori", 150),
    ("Grains", "Rice, raw", "Rice, white, long-grain, regular, raw, enriched", "30 g", 30),
    ("Grains", "Oats, dry", "Cereals, oats, regular and quick, not fortified, dry", "40 g", 40),
    ("Grains", "Atta (whole wheat flour)", "Wheat flour, whole-grain (Includes foods for USDA's Food Distribution Program)", "30 g", 30),
    ("Grains", "Quinoa, cooked", "Quinoa, cooked", "1 katori", 150),
    ("Grains", "Millet (bajra), cooked", "Millet, cooked", "1 katori", 150),
    ("Grains", "Dalia (bulgur), cooked", "Bulgur, cooked", "1 katori", 150),
    ("Grains", "Barley (jau), cooked", "Barley, pearled, cooked", "1 katori", 150),
    ("Grains", "Amaranth (rajgira), cooked", "Amaranth grain, cooked", "1 katori", 150),
    ("Grains", "Bread, brown (whole wheat)", "Bread, whole-wheat, commercially prepared", "1 slice", 28),
    ("Grains", "Bread, white", "Bread, white, commercially prepared, toasted", "1 slice", 25),
    ("Grains", "Naan (store-bought)", "Bread, naan, plain, commercially prepared, refrigerated", "1 naan", 90),
    ("Grains", "Pasta, cooked", "Pasta, cooked, enriched, without added salt", "1 katori", 140),
    ("Grains", "Noodles, cooked", "Noodles, egg, cooked, enriched, with added salt", "1 katori", 160),
    ("Grains", "Corn flakes", "Cereals ready-to-eat, RALSTON Corn Flakes", "1 bowl", 30),
    ("Grains", "Popcorn, plain", "Snacks, popcorn, air-popped", "1 cup", 8),

    ("Fruits", "Banana (kela)", "Bananas, raw", "1 medium", 118),
    ("Fruits", "Apple (seb)", "Apples, raw, with skin (Includes foods for USDA's Food Distribution Program)", "1 medium", 180),
    ("Fruits", "Mango (aam)", "Mangos, raw", "1 cup sliced", 165),
    ("Fruits", "Papaya (papita)", "Papayas, raw", "1 cup", 145),
    ("Fruits", "Orange (santra)", "Oranges, raw, all commercial varieties", "1 medium", 130),
    ("Fruits", "Guava (amrood)", "Guavas, common, raw", "1 medium", 55),
    ("Fruits", "Grapes (angoor)", "Grapes, red or green (European type, such as Thompson seedless), raw", "1 cup", 150),
    ("Fruits", "Watermelon (tarbooz)", "Watermelon, raw", "1 cup", 150),
    ("Fruits", "Pomegranate (anaar)", "Pomegranates, raw", "1/2 fruit", 140),
    ("Fruits", "Pineapple (ananas)", "Pineapple, raw, all varieties", "1 cup", 165),
    ("Fruits", "Chikoo (sapodilla)", "Sapodilla, raw", "1 fruit", 170),
    ("Fruits", "Jackfruit (kathal)", "Jackfruit, raw", "1 cup", 165),
    ("Fruits", "Litchi", "Litchis, raw", "10 litchis", 100),
    ("Fruits", "Custard apple (sitaphal)", "Sugar-apples, (sweetsop), raw", "1 fruit", 155),
    ("Fruits", "Muskmelon (kharbooja)", "Melons, cantaloupe, raw", "1 cup", 160),
    ("Fruits", "Pear (nashpati)", "Pears, raw", "1 medium", 178),
    ("Fruits", "Strawberries", "Strawberries, raw", "1 cup", 150),
    ("Fruits", "Kiwi", "Kiwifruit, green, raw", "1 kiwi", 70),
    ("Fruits", "Plum (aloo bukhara)", "Plums, raw", "1 plum", 65),
    ("Fruits", "Peach (aadoo)", "Peaches, yellow, raw", "1 medium", 150),
    ("Fruits", "Cherries", "Cherries, sweet, raw", "1 cup", 140),
    ("Fruits", "Avocado", "Avocados, raw, all commercial varieties", "1/2 avocado", 100),
    ("Fruits", "Dates (khajoor)", "Dates, medjool", "2 dates", 48),
    ("Fruits", "Raisins (kishmish)", "Raisins, golden, seedless", "1 tbsp", 10),
    ("Fruits", "Coconut, fresh (nariyal)", "Nuts, coconut meat, raw", "30 g", 30),
    ("Fruits", "Lemon (nimbu)", "Lemons, raw, without peel", "1 lemon", 60),

    ("Vegetables", "Cucumber (kheera)", "Cucumber, with peel, raw", "1 cup", 120),
    ("Vegetables", "Tomato (tamatar)", "Tomatoes, red, ripe, raw, year round average", "1 medium", 120),
    ("Vegetables", "Onion (pyaaz)", "Onions, raw", "1 medium", 110),
    ("Vegetables", "Carrot (gajar)", "Carrots, raw", "1 medium", 60),
    ("Vegetables", "Spinach (palak)", "Spinach, raw", "1 cup", 30),
    ("Vegetables", "Broccoli", "Broccoli, raw", "1 cup", 90),
    ("Vegetables", "Cauliflower (gobhi)", "Cauliflower, raw", "1 cup", 100),
    ("Vegetables", "Cabbage (patta gobhi)", "Cabbage, raw", "1 cup", 90),
    ("Vegetables", "Beetroot (chukandar)", "Beets, raw", "1 medium", 80),
    ("Vegetables", "Mushroom", "Mushrooms, white, raw", "1 cup", 70),
    ("Vegetables", "Okra (bhindi), boiled", "Okra, cooked, boiled, drained, without salt", "1 cup", 160),
    ("Vegetables", "Bitter gourd (karela)", "Balsam-pear (bitter gourd), pods, raw", "1 cup", 95),
    ("Vegetables", "Green peas (matar), boiled", "Peas, green, cooked, boiled, drained, without salt", "1 katori", 100),
    ("Vegetables", "Sweet corn, boiled (bhutta)", "Corn, sweet, yellow, cooked, boiled, drained, without salt", "1 cup", 150),
    ("Vegetables", "Potato, boiled (aloo)", "Potatoes, boiled, cooked without skin, flesh, without salt", "1 medium", 150),
    ("Vegetables", "Sweet potato, boiled (shakarkandi)", "Sweet potato, cooked, boiled, without skin", "1 medium", 150),

    ("Nuts & seeds", "Almonds (badam)", "Nuts, almonds", "10 almonds", 12),
    ("Nuts & seeds", "Cashews (kaju)", "Nuts, cashew nuts, raw", "10 cashews", 15),
    ("Nuts & seeds", "Walnuts (akhrot)", "Nuts, walnuts, english", "5 halves", 10),
    ("Nuts & seeds", "Pistachios (pista)", "Nuts, pistachio nuts, dry roasted, without salt added", "20 pistachios", 15),
    ("Nuts & seeds", "Peanuts, roasted (moongfali)", "Peanuts, all types, dry-roasted, without salt", "1 handful", 30),
    ("Nuts & seeds", "Peanuts, raw", "Peanuts, all types, raw", "1 handful", 30),
    ("Nuts & seeds", "Peanut butter", "Peanut butter, smooth style, with salt (Includes foods for USDA's Food Distribution Program)", "1 tbsp", 16),
    ("Nuts & seeds", "Chia seeds", "Seeds, chia seeds, dried", "1 tbsp", 12),
    ("Nuts & seeds", "Flax seeds (alsi)", "Seeds, flaxseed", "1 tbsp", 10),
    ("Nuts & seeds", "Pumpkin seeds", "Seeds, pumpkin and squash seed kernels, dried", "1 tbsp", 10),
    ("Nuts & seeds", "Sunflower seeds", "Seeds, sunflower seed kernels, dried", "1 tbsp", 10),
    ("Nuts & seeds", "Sesame seeds (til)", "Seeds, sesame seeds, whole, dried", "1 tbsp", 9),

    ("Oils & sugar", "Ghee", "Butter, Clarified butter (ghee)", "1 tsp", 5),
    ("Oils & sugar", "Butter (makhan)", "Butter, salted", "1 tsp", 5),
    ("Oils & sugar", "Mustard oil", "Oil, mustard", "1 tsp", 5),
    ("Oils & sugar", "Coconut oil", "Oil, coconut", "1 tsp", 5),
    ("Oils & sugar", "Sunflower oil", "Oil, sunflower, linoleic, (approx. 65%)", "1 tsp", 5),
    ("Oils & sugar", "Sugar (cheeni)", "Sugars, granulated", "1 tsp", 5),
    ("Oils & sugar", "Brown sugar / jaggery-style", "Sugars, brown", "1 tsp", 5),
    ("Oils & sugar", "Honey (shahad)", "Honey", "1 tsp", 7),
    ("Oils & sugar", "Jam", "Jams and preserves", "1 tbsp", 20),
    ("Oils & sugar", "Dark chocolate (70-85%)", "Chocolate, dark, 70-85% cacao solids", "2 squares", 20),

    ("Drinks", "Black coffee", "Beverages, coffee, brewed, prepared with tap water", "1 cup", 240),
    ("Drinks", "Black tea", "Beverages, tea, black, brewed, prepared with tap water", "1 cup", 240),
    ("Drinks", "Coconut water (nariyal pani)", "Nuts, coconut water (liquid from coconuts)", "1 glass", 240),
    ("Drinks", "Cola", "Beverages, carbonated, cola, regular", "1 can", 330),
]

# INDB dishes sorted into categories by name; the first rule that matches wins.
INDB_RULES = [
    ("Non-veg", r"chicken|mutton|fish|\begg|\banda\b|keema|prawn|meat|lamb|salami|machli|gushtaba|yakhni|kebab|kabab"),
    ("Soups", r"soup|consomme|stock|shorba"),
    ("Drinks", r"\btea\b|chai|coffee|lassi|milkshake|shake|juice|sharbat|drink|punch|lemonade|cooler|squash|kehwa|canjee|nog|cocoa|\bmilk\b"),
    ("Sweets", r"kheer|halwa|ladoo|laddoo|burfi|barfi|jamun|rasgulla|cake|ice ?cream|custard|pudding|payasam|rabri|biscuit|cookie|sweet|gateau|tart|flan|pavlova|souffle|mousse|meringue|jelly|fudge|chikki|cream|drops"),
    ("Breads", r"chapati|\broti\b|parantha|paratha|naan|poori|puri\b|bhatura|thepla|kulcha|puranpoli|pancake"),
    ("South Indian", r"idli|dosa|uttapam|vada|vadai|appam|upma|pongal|pesarattu|sambar|rasam|bonda|poha|cheela|chilla"),
    ("Rice", r"rice|pulao|biryani|biriyani|khichdi|khichri|khitchdi|bhat\b|chawal|daliya|dalia|porridge"),
    ("Dals & pulses", r"\bdal\b|dhal|rajmah|rajma|channa|chana|chole|moong|masoor|urad|kadhi|lentil|sprout|moth|kulthi|dalma"),
    ("Snacks", r"pakora|pakoda|samosa|kachori|cutlet|tikki|dhokla|khaman|chaat|\bchat\b|bhel|sandwich|roll|pizza|burger|pav|namak|mathri|chips|fritter|patties|patty|toast|mixture|chivda"),
    ("Salads & raita", r"salad|raita"),
    ("Chutneys & pickles", r"chutney|pickle|achaar|achar|\bjam\b|dip\b|sauce|preserve|mayonnaise|dressing|powder|masala$"),
    ("Curries & sabzi", r"curry|sabzi|sabji|subji|paneer|aloo|gobhi|bhindi|baingan|kofta|korma|masala|bhartha|bharta|matar|palak|mushroom|kathal|ghiya|lauki|bhujia|stew|manchurian|methi|kaddu|tinda|karela|vegetable"),
]
CATEGORY_ORDER = [
    "Proteins", "Dals & pulses", "Breads", "Rice", "Curries & sabzi", "Non-veg", "South Indian", "Snacks",
    "Dairy", "Fruits", "Vegetables", "Nuts & seeds", "Grains", "Sweets", "Drinks", "Soups",
    "Salads & raita", "Chutneys & pickles", "Oils & sugar", "Other",
]
NUTRIENTS = {"1008": "kcal", "1003": "p", "1005": "c", "1004": "f", "1079": "fib"}
# INDB adds the whole pan of frying oil to some recipes, so one samosa came out at 814 kcal and a
# bowl of chilli paneer at 2,309. Most of that oil stays in the pan. For those recipes the oil is
# replaced by what the food soaks up: grams of fat per 100 g of the finished dish, set by the kind
# of dish. These are typical values for fried foods, not lab results, and the app says so.
FRIED_MIN_FAT = 30
NOT_FRIED = re.compile(
    r"mayonnaise|dressing|sauce$|pickle|achaar|achar|baghar|tadka|chutney|burfi|cookie|pastry|"
    r"cream horn|masala \(|masala$|icing|butter|oil\b", re.I)
SOAKED_FAT = [  # first match wins
    (r"gulab jamun", 12), (r"mal ?pua|meethi poori|sweet poori", 18), (r"ghujia|gunjia|lavang", 22),
    (r"namak para|mathri|\bsev\b|chips|murukku|papdi|muthia|jeera", 32),
    (r"raita", 6), (r"dahi vada|dahi bhalla", 8), (r"soup|yakhni", 6), (r"kadhi", 6),
    (r"poori|bhatura|kachori|khasta", 21),
    (r"uttapam|cheela|chilla|appam", 9), (r"pulao|bhel|chaat|spaghetti|burger", 9),
    (r"curry|chilli paneer|manchurian|korma|dum aloo|chaman|sweet and sour|creamed|tomato fish|korma|nargisi", 10),
    (r"sabzi|\(dry\)|jackfruit/|crispy okra|yam fried", 12),
    (r"kebab|chop|fish|fillet|finger", 14),
    (r"samosa|spring roll|bread roll|cheese ball|aigrette", 18),
    (r".", 17),  # pakora, vada, cutlet, tikki, bonda
]
# Servings that are not what a person is handed: one "cookie" of 219 g, one gulab jamun of 157 g.
PIECE_GRAMS = [(r"gulab jamun", 50), (r"cookie|biscuit", 15), (r"nargisi|kofta\)", 120)]
BOWL_G = 150


# INDB's tea and coffee are nearly all water (16 kcal per 100 g). A home cup is about half toned
# milk with two teaspoons of sugar; appam is listed with more fat than a paratha.
HOME_VALUES = {
    "indb-ASC001": {"kcal": 50, "p": 1.7, "c": 7.9, "f": 1.5, "fib": 0, "unit": "1 cup", "unitG": 150},
    "indb-BFP008": {"kcal": 50, "p": 1.7, "c": 7.9, "f": 1.5, "fib": 0, "unit": "1 cup", "unitG": 150},
    "indb-BFP153": {"kcal": 200, "p": 4, "c": 33, "f": 6, "fib": 2, "unit": "1 appam", "unitG": 60},
}


def as_eaten(item: dict) -> None:
    item.update(HOME_VALUES.get(item["id"], {}))
    low = item["name"].lower()
    if item["f"] > FRIED_MIN_FAT and not NOT_FRIED.search(low):
        fat = next(f for pat, f in SOAKED_FAT if re.search(pat, low))
        k = (100 - fat) / (100 - item["f"])  # everything but the oil, scaled back up to 100 g
        dry = 100 - item["f"]
        item["p"], item["c"], item["fib"] = (round(item[n] * k, 1) for n in ("p", "c", "fib"))
        item["f"] = fat
        item["kcal"] = round(4 * item["p"] + 4 * item["c"] + 9 * fat, 1)
        if item["unit"] != "100 g":
            g = item["unitG"] * dry / (100 - fat)
            item["unitG"] = BOWL_G if "bowl" in item["unit"] else round(g)
        item["fried"] = True
    if item["unit"] != "100 g":
        for pat, g in PIECE_GRAMS:
            if re.search(pat, low) and item["unitG"] > g * 1.5 and "bowl" not in item["unit"]:
                item["unitG"] = g
        if "ice" in item["unit"] and "cream" in item["unit"]:
            item["unitG"] = min(item["unitG"], 100)
        # A single serving this large is the whole tin or tray: show it per 100 g instead.
        if item["kcal"] * item["unitG"] / 100 > 700:
            item["unit"], item["unitG"] = "100 g", 100


def usda_foods():
    desc_to_id = {}
    with open(USDA / "food.csv", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            desc_to_id[row["description"]] = row["fdc_id"]
    wanted = {desc_to_id[d]: d for _, _, d, _, _ in USDA_PICKS if d in desc_to_id}
    missing = [d for _, _, d, _, _ in USDA_PICKS if d not in desc_to_id]
    if missing:
        raise SystemExit(f"USDA descriptions not found: {missing}")
    values: dict[str, dict] = {fid: {} for fid in wanted}
    with open(USDA / "food_nutrient.csv", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            fid, nid = row["fdc_id"], row["nutrient_id"]
            if fid in values and nid in NUTRIENTS:
                values[fid][NUTRIENTS[nid]] = float(row["amount"])
    out = []
    for cat, name, desc, unit, grams in USDA_PICKS:
        fid = desc_to_id[desc]
        v = values[fid]
        if "kcal" not in v:
            raise SystemExit(f"No energy value for {desc}")
        out.append({
            "id": f"usda-{fid}", "name": name, "cat": cat, "src": "USDA",
            "kcal": round(v["kcal"], 1), "p": round(v.get("p", 0), 1), "c": round(v.get("c", 0), 1),
            "f": round(v.get("f", 0), 1), "fib": round(v.get("fib", 0), 1),
            "unit": unit, "unitG": grams,
        })
    return out


def indb_category(name: str) -> str:
    low = name.lower()
    for cat, pat in INDB_RULES:
        if re.search(pat, low):
            return cat
    return "Other"


def indb_foods():
    raw = json.loads((ROOT / "data" / "foods.json").read_text(encoding="utf-8"))["foods"]
    out = []
    for x in raw:
        p = x["per100g"]
        unit, g = x.get("servingUnit"), x.get("servingG")
        ok_serving = unit and g and 15 <= g <= 600
        cat = indb_category(x["name"])
        item = {
            "id": f"indb-{x['code']}", "name": x["name"], "cat": cat, "src": "INDB",
            "kcal": round(p["kcal"], 1), "p": round(p["proteinG"], 1), "c": round(p["carbsG"], 1),
            "f": round(p["fatG"], 1), "fib": round(p["fiberG"], 1),
            "unit": f"1 {unit}" if ok_serving else "100 g", "unitG": g if ok_serving else 100,
        }
        as_eaten(item)
        out.append(item)
    return out


# Foods missing from SR Legacy, taken from USDA FNDDS (Survey) records, values per 100 g.
USDA_EXTRA = [
    {"id": "usda-2705740", "name": "Paneer", "cat": "Proteins", "src": "USDA",
     "kcal": 299, "p": 15.9, "c": 22.5, "f": 15.5, "fib": 0, "unit": "100 g", "unitG": 100},
    # One part whole-milk curd to two parts water, the usual way chaas is made at home.
    {"id": "mix-chaas", "name": "Chaas (thin buttermilk)", "cat": "Drinks", "src": "USDA",
     "kcal": 20, "p": 1.2, "c": 1.6, "f": 1.1, "fib": 0, "unit": "1 glass", "unitG": 250},
]

# Shown first in the app before the user types anything.
POPULAR = [
    "indb-ASC096", "indb-ASC113", "usda-2705740", "usda-173424", "usda-171477", "indb-ASC144", "indb-BFP148",
    "indb-ASC146", "indb-BFP044", "indb-ASC097", "indb-ASC167", "indb-ASC165", "usda-169957", "usda-171284",
    "usda-171267", "indb-ASC195", "indb-ASC122", "usda-173944", "usda-168878", "usda-170567", "usda-173177",
]


def main():
    foods = usda_foods() + USDA_EXTRA + indb_foods()
    ids = {f["id"] for f in foods}
    bad = [i for i in POPULAR if i not in ids]
    if bad:
        print("popular ids not found:", bad)
    order = {c: i for i, c in enumerate(CATEGORY_ORDER)}
    foods.sort(key=lambda x: (order[x["cat"]], x["name"].lower()))
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps({
        "sources": {
            "INDB": "Indian Nutrient Databank, github.com/lindsayjaacks/Indian-Nutrient-Databank-INDB-",
            "USDA": "USDA FoodData Central, SR Legacy (public domain)",
        },
        "categories": [c for c in CATEGORY_ORDER if any(f["cat"] == c for f in foods)],
        "popular": [i for i in POPULAR if i in ids],
        "foods": foods,
    }, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    from collections import Counter
    print(len(foods), "foods ->", OUT)
    print(Counter(f["cat"] for f in foods))


if __name__ == "__main__":
    main()
