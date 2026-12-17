// What this person usually eats at each meal, from their own diary, and one good idea for the next
// meal today. Everything is worked out on the phone from what was logged.
import { FOODS, nutrientsFor } from './foods';
import { sumItems, todayKey } from './nutrition';
import type { AppState } from './store';
import type { FoodItem, MealEntry, MealType, Profile } from './types';

export const MEAL_ORDER: MealType[] = ['Breakfast', 'Lunch', 'Snacks', 'Dinner'];
/** Share of the day's calories, and the hour (24 h) after which the meal has probably been skipped. */
export const MEAL_PLAN: Record<MealType, { share: number; until: number }> = {
  Breakfast: { share: 0.25, until: 11.5 }, Lunch: { share: 0.35, until: 16 }, Snacks: { share: 0.1, until: 19 }, Dinner: { share: 0.3, until: 23.5 },
};

export type Combo = { name: string; items: FoodItem[]; times: number };

const NON_VEG = /\b(chicken|mutton|lamb|fish|prawn|shrimp|crab|keema|meat|beef|pork|ham|bacon|egg|eggs|anda|omelette|omlet|machli|murg|murgh)\b/i;
const isNonVeg = (name: string) => NON_VEG.test(name) && !/egg ?less|without egg|vegetarian|vegeterian/i.test(name);
const EGG = /\b(egg|eggs|anda|omelette|omlet)\b/i;
const DAIRY = /\b(milk|curd|dahi|yogurt|paneer|cheese|butter|buttermilk|chaas|lassi|raita|kheer|ghee|cream|khoya|rasmalai|rasgulla)\b/i;
const GLUTEN = /\b(roti|chapati|bread|paratha|naan|poori|puri|bhatura|wheat|maida|pasta|noodles?|semolina|rava|suji|upma|dalia|biscuit|cake|samosa|kachori|seviyan|vermicelli|oats)\b/i;
const NUTS = /\b(almonds?|badam|cashews?|kaju|walnuts?|peanuts?|groundnuts?|pista|pistachios?|nuts?|poha|coconut chutney)\b/i;
const SOY = /\b(soya|soy|soyabean|tofu)\b/i;
const ROOTS = /\b(onion|garlic|potato|aloo|carrot|gajar|radish|mooli|beetroot|ginger|egg|curry)\b/i;
const SWEET = /\b(sugar|halwa|kheer|ladoo|laddu|barfi|jalebi|rasgulla|gulab|cake|ice cream|juice|shake|sweet)\b/i;

/** Whether a suggestion is fine for what this person eats and avoids. It goes by the dish's name, so
 *  it is a helpful filter, not an allergy check. */
export function suits(name: string, p: Pick<Profile, 'diet' | 'avoid' | 'conditions'>, eatsMeat: boolean) {
  const diet = p.diet ?? (eatsMeat ? 'nonveg' : 'veg');
  const egg = EGG.test(name) && isNonVeg(name);
  if (diet !== 'nonveg' && isNonVeg(name) && !(egg && diet === 'egg')) return false;
  if (diet === 'vegan' && DAIRY.test(name)) return false;
  if (diet === 'jain' && ROOTS.test(name)) return false;
  const no = p.avoid ?? [];
  if ((no.includes('dairy') && DAIRY.test(name)) || (no.includes('gluten') && GLUTEN.test(name)) || (no.includes('nuts') && NUTS.test(name)) || (no.includes('soy') && SOY.test(name))) return false;
  return !((p.conditions?.includes('diabetes') || p.conditions?.includes('prediabetes')) && SWEET.test(name));
}

const keyOf = (items: FoodItem[]) => items.map((i) => i.name.toLowerCase()).sort().join('|');

/** "Dal, Roti, Curd" */
export const comboName = (items: FoodItem[]) => items.map((i) => i.name.replace(/\s*\(.*?\)/g, '')).join(', ');

/** Meals of this type eaten at least twice in the last 45 days, most frequent first. Foods added one
 *  by one on the same day count as one meal. The newest version keeps its portions. */
export function usualMeals(meals: MealEntry[], type: MealType, limit = 4): Combo[] {
  const from = new Date(); from.setDate(from.getDate() - 45);
  const days = new Map<string, FoodItem[]>();
  for (const m of [...meals].sort((a, b) => a.at.localeCompare(b.at))) {
    if (m.mealType !== type || m.date < todayKey(from)) continue;
    days.set(m.date, [...(days.get(m.date) ?? []), ...m.items]);
  }
  const combos = new Map<string, Combo>();
  const add = (items: FoodItem[]) => {
    const k = keyOf(items);
    combos.set(k, { name: comboName(items), items, times: (combos.get(k)?.times ?? 0) + 1 });
  };
  for (const items of days.values()) {
    if (items.length > 1 && items.length <= 6) add(items);
    for (const i of items) add([i]);
  }
  // A single food that only ever comes with the same full meal would just repeat it.
  const all = [...combos.values()].filter((c) => c.times >= 2);
  const full = all.filter((c) => c.items.length > 1);
  return all
    .filter((c) => c.items.length > 1 || !full.some((f) => f.times >= c.times && f.items.some((i) => i.name === c.items[0].name)))
    // A whole meal in one tap saves more than a single food, so those lead.
    .sort((a, b) => Number(b.items.length > 1) - Number(a.items.length > 1) || b.times - a.times)
    .slice(0, limit);
}

/** Ready-made plates from the bundled food list: [food id, servings]. */
const IDEAS: Record<MealType, [string, number][][]> = {
  Breakfast: [
    [['Poha', 1.5], ['Curd / dahi (whole milk)', 1]],
    [['Idli', 3], ['Sambar', 0.5]],
    [['Gram flour chilla/cheela (Besan chilla/cheela)', 3], ['Curd / dahi (whole milk)', 1]],
    [['Egg, boiled (anda)', 2], ['Bread, brown (whole wheat)', 2]],
    [['Oats, dry', 1], ['Milk, toned (2%)', 1], ['Banana (kela)', 1]],
  ],
  Lunch: [
    [['Chapati/Roti', 3], ['Kidney bean curry (Rajmah curry)', 1.5], ['Curd / dahi (whole milk)', 1]],
    [['White rice, cooked (chawal)', 1], ['Washed moong dal (Dhuli moong ki dal)', 1.5], ['Curd / dahi (whole milk)', 1]],
    [['Chapati/Roti', 3], ['Paneer curry', 1]],
    [['Chapati/Roti', 2], ['Chicken curry', 1], ['Curd / dahi (whole milk)', 1]],
    [['White rice, cooked (chawal)', 1], ['Fish curry (Machli curry)', 1]],
    [['White rice, cooked (chawal)', 1], ['Washed moong dal (Dhuli moong ki dal)', 2]],
  ],
  Snacks: [
    [['Sprouted moong salad', 1]],
    [['Chaas (thin buttermilk)', 1], ['Almonds (badam)', 1]],
    [['Banana (kela)', 1]],
    [['Apple (seb)', 1]],
    [['Egg, boiled (anda)', 2]],
    [['Curd / dahi (whole milk)', 1], ['Apple (seb)', 1]],
  ],
  Dinner: [
    [['Chapati/Roti', 2], ['Washed moong dal (Dhuli moong ki dal)', 1.5], ['Curd / dahi (whole milk)', 1]],
    [['Chapati/Roti', 2], ['Paneer', 1], ['Cucumber and yogurt salad (Kheere aur dahi ka salad)', 1]],
    [['Chapati/Roti', 2], ['Soyabean curry', 1.5]],
    [['Chapati/Roti', 2], ['Chicken curry', 1]],
    [['Gram flour chilla/cheela (Besan chilla/cheela)', 3], ['Curd / dahi (whole milk)', 1]],
    [['White rice, cooked (chawal)', 1], ['Washed moong dal (Dhuli moong ki dal)', 2]],
  ],
};
const byName = new Map(FOODS.map((f) => [f.name, f]));
const build = (plate: [string, number][]): FoodItem[] =>
  plate.flatMap(([n, s]) => { const f = byName.get(n); return f ? [nutrientsFor(f, f.unitG * s)] : []; });

/** Every plate idea, for tests. */
export const ideaNames = () => Object.values(IDEAS).flat(2).map(([n]) => n);

export type NextMeal = { type: MealType; budget: number; options: (Combo & { kcal: number; proteinG: number; usual: boolean })[] };

/** The next meal not logged yet today, what it can be, and plates that fit: first this person's own
 *  usual meals, then simple ideas that fit what they eat and avoid. Without a saved diet, meat, fish
 *  and eggs are only suggested to people who log them. */
export function nextMeal(s: AppState, left: { kcal: number; proteinG: number; day: number }, now = new Date()): NextMeal | null {
  if (s.fast || left.kcal < 120) return null;
  const hour = now.getHours() + now.getMinutes() / 60;
  const done = new Set(s.meals.filter((m) => m.date === todayKey(now)).map((m) => m.mealType));
  const ahead = MEAL_ORDER.filter((t) => !done.has(t) && hour < MEAL_PLAN[t].until);
  const type = ahead[0];
  if (!type) return null;
  const share = MEAL_PLAN[type].share / ahead.reduce((a, t) => a + MEAL_PLAN[t].share, 0);
  // Meals that weren't logged earlier don't turn the next one into a feast.
  const budget = Math.round(Math.min(left.kcal * share, left.day * MEAL_PLAN[type].share * 1.4) / 10) * 10;
  const proteinAim = Math.max(0, left.proteinG * share);
  const eatsMeat = s.meals.some((m) => m.items.some((i) => isNonVeg(i.name)));

  const own = usualMeals(s.meals, type, 6).map((c) => ({ ...c, usual: true }));
  const ideas = IDEAS[type].map(build).filter((items) => items.length && items.every((i) => suits(i.name, s.profile, eatsMeat)))
    .map((items) => ({ name: comboName(items), items, times: 0, usual: false }));
  const seen = new Set<string>();
  const options = [...own, ...ideas]
    .filter((c) => { const k = keyOf(c.items); return seen.has(k) ? false : (seen.add(k), true); })
    .map((c) => { const t = sumItems(c.items); return { ...c, kcal: t.kcal, proteinG: t.proteinG }; })
    .filter((c) => c.kcal <= budget * 1.1 && c.kcal >= Math.min(budget * 0.35, 80))
    .map((c) => ({ c, score: Math.min(1, proteinAim ? c.proteinG / proteinAim : 1) * 2 - Math.abs(budget - c.kcal) / budget + (c.usual ? 0.6 : 0) }))
    .sort((a, b) => b.score - a.score)
    .map((x) => x.c)
    .slice(0, 5);
  return options.length ? { type, budget, options } : null;
}
