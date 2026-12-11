// Added sugar: the hidden calories in chai, coffee, mithai and drinks.
// Estimates per 100 g of the dish (or per cup for chai and coffee, where you set the teaspoons).
import { todayKey } from './nutrition';
import type { FoodItem, MealEntry } from './types';

/** WHO: free sugars under 10% of energy, ideally under 5% (about 25 g, 6 teaspoons). */
export const SUGAR_IDEAL_G = 25;
export const SUGAR_MAX_G = 50;
export const TSP_G = 4;

const RULES: [RegExp, number][] = [
  [/jalebi|imarti/i, 45],
  [/gulab jamun|rasgull?a|rosogolla|cham ?cham|rasmalai|rabri/i, 30],
  [/ladd?oo|laddu|barfi|burfi|peda|mysore pak|soan papdi|kaju katli|halwa|sheera|mithai|sweet/i, 35],
  [/chocolate|candy|toffee/i, 48],
  [/cake|pastry|muffin|brownie|doughnut|donut/i, 32],
  [/ice cream|kulfi|falooda/i, 21],
  [/kheer|payasam|seviyan|phirni|custard/i, 13],
  [/biscuit|cookie|rusk/i, 22],
  [/cola|soda|soft drink|cold drink|pepsi|coke|sprite|fanta|thums up|limca|frooti|maaza|slice|energy drink/i, 10.5],
  [/juice(?!.*fresh)|sharbat|rooh afza|squash|nimbu pani|shikanji|lemonade/i, 9],
  [/sweet lassi|lassi(?!.*salt)|milkshake|shake|cold coffee|frappe/i, 10],
  [/jam|honey|jaggery|gur|chikki|syrup/i, 60],
  [/cornflakes|muesli|granola/i, 15],
];
const TEA = /\b(chai|tea|coffee|cappuccino|latte)\b/i;
const NO_SUGAR = /\b(no sugar|sugar ?free|unsweetened|black coffee|green tea|black tea|salted|without sugar)\b/i;

/** Grams of added sugar in one logged food. `tsp` is how many teaspoons you take in a cup of chai or coffee. */
export function sugarIn(i: Pick<FoodItem, 'name' | 'grams'>, tsp: number): number {
  if (NO_SUGAR.test(i.name)) return 0;
  if (TEA.test(i.name) && !/cold coffee|frappe/i.test(i.name)) return Math.round(Math.max(1, i.grams / 150) * tsp * TSP_G * 10) / 10;
  const r = RULES.find(([re]) => re.test(i.name));
  return r ? Math.round((i.grams * r[1]) / 10) / 10 : 0;
}

export const isCaffeinated = (name: string) => TEA.test(name) && !/green tea|herbal/i.test(name);
/** Rough caffeine: chai about 40 mg a cup, filter coffee about 90 mg. */
export const caffeineIn = (i: Pick<FoodItem, 'name' | 'grams'>) =>
  !isCaffeinated(i.name) ? 0 : Math.round(Math.max(1, i.grams / 150) * (/coffee|cappuccino|latte/i.test(i.name) ? 90 : 40));

export type SugarDay = {
  key: string;
  sugar: number;
  cups: number;
  caffeine: number;
  lastCup?: string;
  items: { name: string; sugar: number; at: string }[];
};

export function sugarDay(meals: MealEntry[], key: string, tsp: number): SugarDay {
  const ms = meals.filter((m) => m.date === key);
  const items = ms.flatMap((m) => m.items.map((i) => ({ name: i.name, sugar: sugarIn(i, tsp), at: m.at, caf: caffeineIn(i), grams: i.grams })));
  const cupsList = items.filter((i) => i.caf > 0);
  return {
    key,
    sugar: Math.round(items.reduce((a, i) => a + i.sugar, 0)),
    cups: Math.round(cupsList.reduce((a, i) => a + Math.max(1, i.grams / 150), 0)),
    caffeine: cupsList.reduce((a, i) => a + i.caf, 0),
    lastCup: cupsList.map((i) => i.at).sort().at(-1),
    items: items.filter((i) => i.sugar > 0).sort((a, b) => b.sugar - a.sugar).map(({ name, sugar, at }) => ({ name, sugar, at })),
  };
}

export function sugarWeek(meals: MealEntry[], tsp: number) {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i));
    return { d, ...sugarDay(meals, todayKey(d), tsp) };
  });
}

export const SWAPS: [string, string][] = [
  ['Cut one teaspoon from each cup of chai', 'Over 3 cups a day that is 12 g of sugar and about 1.3 kg a year.'],
  ['Have fruit after a meal instead of mithai', 'A banana has natural sugar with fibre; a gulab jamun has about 15 g of added sugar.'],
  ['Chaas instead of sweet lassi', 'Saves about 25 g of sugar a glass.'],
  ['Nimbu pani with a pinch of salt and no sugar', 'Just as refreshing in summer, with no sugar at all.'],
];

export const sugarColor = (g: number) => (g <= SUGAR_IDEAL_G ? '#55C98F' : g <= SUGAR_MAX_G ? '#F2B33D' : '#FF6B4A');
