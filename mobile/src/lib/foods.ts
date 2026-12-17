import data from '@/data/foods.json';
import type { FoodItem } from './types';

/** One food from the bundled list. Nutrients are per 100 g; `unit`/`unitG` is a usual serving. */
export type Food = {
  id: string; name: string; cat: string; src: 'INDB' | 'USDA';
  kcal: number; p: number; c: number; f: number; fib: number;
  unit: string; unitG: number;
  /** Deep-fried: fat is an estimate of the oil soaked up, not the INDB figure (see build_app_foods.py). */
  fried?: boolean;
};

export const FOODS = data.foods as Food[];
export const CATEGORIES: string[] = data.categories;
const byId = new Map(FOODS.map((f) => [f.id, f]));
export const POPULAR: Food[] = data.popular.map((id) => byId.get(id)).filter((f): f is Food => !!f);

const words = (s: string) => s.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
const index = FOODS.map((f) => ({ f, tokens: words(f.name), low: f.name.toLowerCase() }));

/** Every typed word must start a word of the food's name (so "dal mak" finds "Dal makhani").
 *  Names that start with the query come first, then shorter names. Works offline. */
export function searchFoods(query: string, limit = 40): Food[] {
  const q = words(query);
  if (!q.length) return [];
  const head = query.trim().toLowerCase();
  return index
    .filter(({ tokens }) => q.every((w) => tokens.some((t) => t.startsWith(w))))
    .sort((a, b) => Number(b.low.startsWith(head)) - Number(a.low.startsWith(head)) || a.low.length - b.low.length)
    .slice(0, limit)
    .map((x) => x.f);
}

export function inCategory(cat: string): Food[] {
  return FOODS.filter((f) => f.cat === cat);
}

export function nutrientsFor(food: Food, grams: number): FoodItem {
  const k = grams / 100;
  const r = (n: number) => Math.round(n * k * 10) / 10;
  return { name: food.name, grams: Math.round(grams), kcal: Math.round(food.kcal * k), proteinG: r(food.p), carbsG: r(food.c), fatG: r(food.f), fiberG: r(food.fib) };
}

export const SOURCE_NAME = { INDB: 'Indian Nutrient Databank', USDA: 'USDA FoodData Central' } as const;
