// Menu helper: turn the text read from a restaurant menu into dishes from the food list,
// then rank them by how well they fit the calories and protein left today. All on the phone.
import MODEL from '@/data/dishModel.json';
import { FOODS } from './foods';
import type { FoodItem } from './types';

/** Restaurant servings are usually bigger and oilier than home ones. */
export const RESTAURANT_FACTOR = 1.25;

const STOP = new Set(['the', 'a', 'of', 'and', 'with', 'in', 'style', 'special', 'house', 'chef', 'chefs', 'our', 'fresh', 'homemade', 'full', 'half', 'plate', 'portion', 'serves', 'veg', 'non', 'cooked', 'raw', 'boiled', 'indian', 'recipe', 'dish', 'served', 'dry', 'gravy', 'boneless', 'crispy', 'spicy', 'pcs', 'piece', 'pieces', 'nos', 'regular', 'large', 'small', 'medium']);
const SPELL: Record<string, string> = {
  panir: 'paneer', paner: 'paneer', makhni: 'makhani', makkhani: 'makhani', murg: 'chicken', murgh: 'chicken', chiken: 'chicken',
  daal: 'dal', dhal: 'dal', tadka: 'tadka', tarka: 'tadka', aaloo: 'aloo', alu: 'aloo', gobhi: 'gobi', mutter: 'matar', mattar: 'matar',
  bhendi: 'bhindi', biriyani: 'biryani', briyani: 'biryani', pulav: 'pulao', pulaw: 'pulao', roomali: 'rumali', chapathi: 'chapati',
  parantha: 'paratha', prantha: 'paratha', dosai: 'dosa', idly: 'idli', vadai: 'vada', wada: 'vada', kofte: 'kofta', chole: 'chole', chhole: 'chole',
  lassi: 'lassi', chai: 'tea', sambhar: 'sambar', uttappam: 'uttapam', uthappam: 'uttapam', manchurian: 'manchurian', noodle: 'noodles',
};
const HEADERS = /^(starters?|appetizers?|soups?|salads?|main ?course|mains|breads?|rotis?|rice|biryanis?|desserts?|sweets|beverages?|drinks|mocktails|shakes|combos?|thalis?|chinese|tandoor|tandoori|south indian|north indian|snacks|sides?|extras?|add ?ons?|menu|veg|non ?veg)$/i;

function tokens(s: string) {
  return s.toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/).filter((w) => w.length > 1).map((w) => SPELL[w] ?? w).filter((w) => !STOP.has(w));
}

type Cand = { name: string; t: string[]; per100: { kcal: number; p: number; c: number; f: number; fib: number }; grams: number; dish: boolean; high: boolean; piece: boolean };
export type MenuFood = { name: string; per100: Cand['per100']; grams: number; high: boolean; piece: boolean };

/** Menu wording → the name used in the dish list. Checked before matching. */
const ALIASES: [RegExp, string][] = [
  [/\b(dal|daal) (tadka|tarka|fry)\b|\b(tadka|yellow) dal\b/i, 'yellow dal moong'],
  [/\b(chole|chhole|chana masala|pindi chana|chole masala)\b/i, 'chana chole chickpeas'],
  [/\b(tandoori|tawa|missi) roti\b|\bphulka\b|\bchapati\b/i, 'roti'],
  [/\b(lachha|laccha|lachedar) paratha\b/i, 'plain paratha'],
  [/\b(butter|garlic|plain|tandoori) naan\b/i, 'naan'],
  [/\bkulcha\b/i, 'naan'],
  [/\b(kadhai|kadai|karahi|handi|masala) chicken\b|\bchicken (kadhai|kadai|karahi|handi|masala|curry)\b/i, 'chicken curry'],
  [/\bchicken (65|lollipop|fry|fried)\b/i, 'chilli chicken'],
  [/\b(kadai|karahi) paneer\b/i, 'kadhai paneer'],
  [/\bpaneer (makhani|lababdar)\b|\bshahi paneer\b/i, 'paneer butter masala'],
  [/\b(murgh|chicken) makhani\b/i, 'butter chicken'],
  [/\b(veg|vegetable|subz|subzi) (dum )?biryani\b/i, 'veg biryani'],
  [/\b(chicken|mutton|gosht|lamb) (dum )?biryani\b|\bhyderabadi biryani\b/i, 'mutton biryani'],
  [/\b(mix|mixed) veg(etable)?s?\b(?!.*(pulao|soup|pakora))/i, 'aloo sabzi'],
  [/\b(hakka|veg) noodles\b|\bchowmein\b/i, 'veg chowmein'],
  [/\b(masala|cutting|kadak|adrak|ginger|elaichi) (chai|tea)\b|^chai$|^tea$/i, 'masala chai'],
  [/\b(filter|hot) coffee\b/i, 'coffee'],
  [/\b(sweet|mango|meethi) lassi\b/i, 'sweet lassi'],
  [/\b(salted|namkeen|masala) lassi\b|\bchaas\b|\bbuttermilk\b/i, 'chaas buttermilk'],
  [/\bkabab\b/i, 'kebab'],
];

const uniq = (xs: string[]) => [...new Set(xs)];
const CONTAINER = /bowl|plate|glass|cup|spoon|dish|jar|katori|basket|mould|box|\bml\b|\bg\b/i;

const DISHES: Cand[] = (MODEL.dishes as { name: string; per100g: { kcal: number; proteinG: number; carbsG: number; fatG: number; fiberG: number }; portionGrams: number; suspect?: boolean; unit?: string | null }[]).map((d) => ({
  name: d.name, t: uniq(tokens(d.name.replace(/[()/]/g, ' '))), piece: !!d.unit,
  per100: { kcal: d.per100g.kcal, p: d.per100g.proteinG, c: d.per100g.carbsG, f: d.per100g.fatG, fib: d.per100g.fiberG },
  grams: d.portionGrams, dish: true, high: !!d.suspect,
}));

/** Each food can be found by its main name or any name in brackets or after a slash. */
const FOOD_CANDS: Cand[] = FOODS.flatMap((f) => {
  const main = f.src === 'USDA' ? f.name.split(',')[0] : f.name.replace(/\(.*?\)/g, ' ');
  const alts = f.src === 'INDB' ? [...f.name.matchAll(/\(([^)]*)\)/g)].flatMap((m) => m[1].split('/')) : [];
  // A sensible single serving: INDB's are sometimes a whole recipe.
  const serving = f.kcal * f.unitG / 100;
  const piece = !CONTAINER.test(f.unit);
  const grams = f.unit === '100 g' || serving > 700 || f.unitG > 350 || (piece && f.unitG > 150) ? (piece || f.kcal > 250 ? 100 : 200) : f.unitG;
  const per100 = { kcal: f.kcal, p: f.p, c: f.c, f: f.f, fib: f.fib };
  return [main, ...alts].map((n) => ({ name: f.name, t: uniq(tokens(n)), per100, grams, dish: false, high: !!f.fried, piece })).filter((c) => c.t.length > 0);
});

const same = (a: string, b: string) => a === b || (a.length >= 5 && b.length >= 5 && (a.startsWith(b) || b.startsWith(a)));

/** The closest dish for a menu line, or null when nothing is close enough. */
export function matchDish(line: string): MenuFood | null {
  let text = line;
  for (const [re, to] of ALIASES) if (re.test(text)) { text = `${to} ${text.replace(re, ' ')}`; break; }
  const lt = tokens(text.replace(/\(.*?\)/g, ' '));
  if (!lt.length || lt.length > 8) return null;
  let best: { c: Cand; s: number } | null = null;
  for (const c of [...DISHES, ...FOOD_CANDS]) {
    if (!c.t.every((w) => lt.some((l) => same(l, w)))) continue;
    const extra = lt.filter((l) => !c.t.some((w) => same(l, w))).length;
    // Longer exact phrases win; the curated dish list wins ties; leftover menu words count against.
    const s = c.t.length * 2 - extra + (c.dish ? 1.5 : 0) - (c.high ? 0.5 : 0);
    if (extra > c.t.length + 1) continue;
    if (!best || s > best.s) best = { c, s };
  }
  return best ? { name: best.c.name, per100: best.c.per100, grams: best.c.grams, high: best.c.high, piece: best.c.piece } : null;
}

/** Menu text lines → cleaned dish lines (prices, numbering and section headers removed). */
export function menuLines(raw: string[]): string[] {
  const out: string[] = [];
  for (const block of raw) {
    for (let line of block.split(/\n/)) {
      line = line
        .replace(/\(\s*\d+\s*(pcs?|pieces?|nos?)?\s*\)/gi, ' ')
        .replace(/(₹|rs\.?|inr)\s*\d+[\d.,]*(\s*\/-)?/gi, ' ')
        .replace(/^\s*\d+[.)]\s+/, '')
        .replace(/\s+\d+([.,]\d+)?(\s*\/-)?\s*$/, '')
        .replace(/[.•·*_|]{2,}/g, ' ').replace(/\s+/g, ' ').trim();
      if (line.length < 3 || HEADERS.test(line) || !/[a-z]/i.test(line)) continue;
      out.push(line);
    }
  }
  return [...new Set(out)];
}

export type MenuPick = {
  line: string;
  food: MenuFood;
  item: FoodItem;
  verdict: 'great' | 'ok' | 'heavy';
  why: string;
  score: number;
};

/** Rank matched dishes for what is left today. */
export function rankMenu(lines: string[], left: { kcal: number; proteinG: number }): { picks: MenuPick[]; unmatched: string[] } {
  const picks: MenuPick[] = [];
  const unmatched: string[] = [];
  const seen = new Set<string>();
  const room = Math.max(350, left.kcal);
  for (const line of lines) {
    const food = matchDish(line);
    if (!food) { unmatched.push(line); continue; }
    if (seen.has(food.name)) continue;
    seen.add(food.name);
    // Breads and sweets come by the piece; plated dishes come bigger than at home.
    const g = Math.round(food.grams * (food.piece ? 1 : RESTAURANT_FACTOR));
    const k = g / 100;
    const r1 = (n: number) => Math.round(n * k * 10) / 10;
    const item: FoodItem = { name: food.name, grams: g, kcal: Math.round(food.per100.kcal * k), proteinG: r1(food.per100.p), carbsG: r1(food.per100.c), fatG: r1(food.per100.f), fiberG: r1(food.per100.fib) };
    const pRatio = item.kcal ? (item.proteinG * 4) / item.kcal : 0;
    const verdict: MenuPick['verdict'] = item.kcal > room ? 'heavy' : item.kcal <= room * 0.6 && pRatio >= 0.15 ? 'great' : item.kcal <= room * 0.8 ? 'ok' : 'heavy';
    const why = verdict === 'heavy'
      ? item.kcal > room ? `${item.kcal - Math.round(room)} kcal over what you have left` : 'Uses most of what you have left'
      : pRatio >= 0.2 ? `Protein-rich for its calories (${Math.round(item.proteinG)} g)` : pRatio >= 0.15 ? `Good protein for the calories` : 'Fits, but low in protein';
    const score = pRatio * 100 - Math.max(0, item.kcal - room) / 8 - item.kcal / 60 + (food.high ? -4 : 0);
    picks.push({ line, food, item, verdict, why, score });
  }
  const order = { great: 0, ok: 1, heavy: 2 };
  picks.sort((a, b) => order[a.verdict] - order[b.verdict] || b.score - a.score);
  return { picks, unmatched };
}
