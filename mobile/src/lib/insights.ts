// Food icons, "how often" stats and time-of-day advice for logged meals. General guidance for
// healthy adults, not medical advice.
import type { GlyphName } from '@/components/Glyphs';
import type { MealEntry, Profile } from './types';

/** A food's kind, for its fallback icon and tint when there is no photo. */
const KINDS: [RegExp, GlyphName, string, string][] = [
  [/\b(chai|tea|kadha|coffee|lassi|chaas|buttermilk|milk|shake|juice|smoothie|sharbat)\b/i, 'cup', '#FFE7CC', '#8A4B12'],
  [/\b(egg|omelette|anda)\b/i, 'egg', '#FFF1C7', '#8A6200'],
  [/\b(chicken|mutton|keema|kebab|kabab|tikka|tandoori|lamb|goat)\b/i, 'drumstick', '#FFDCCC', '#A33A12'],
  [/\b(fish|prawn|shrimp|crab|machli)\b/i, 'fish', '#D9EEF7', '#1F6E9C'],
  [/\b(roti|chapati|phulka|paratha|naan|kulcha|puri|bhatura|thepla|bhakri|bread|toast|pav|bun|dosa|uttapam|chilla|cheela|appam)\b/i, 'roti', '#F6E7C8', '#7A5420'],
  [/\b(rice|biryani|pulao|khichdi|poha|upma|dalia|porridge|idli)\b/i, 'rice', '#EEF2D8', '#56631A'],
  [/\b(samosa|kachori|momo|pakora|pakoda|bhaji|vada|bonda|cutlet|chips|namkeen|bhujia|mixture|fries|biscuit|cookie|rusk)\b/i, 'snack', '#FFE3C4', '#9A5410'],
  [/\b(gulab|halwa|kheer|ladoo|laddu|barfi|jalebi|rasgulla|payasam|rasmalai|sweet|mithai|peda|modak|cake|pastry|muffin|ice cream|kulfi)\b/i, 'cake', '#FCE0EC', '#A3285F'],
  [/\b(banana|apple|mango|orange|mosambi|grapes?|papaya|guava|watermelon|melon|pineapple|fruit|pomegranate|chikoo|salad|sprouts)\b/i, 'apple', '#E1F4D6', '#2F6B1E'],
];

export function foodKind(name: string): { glyph: GlyphName; tint: string; ink: string } {
  const k = KINDS.find(([re]) => re.test(name));
  return k ? { glyph: k[1], tint: k[2], ink: k[3] } : { glyph: 'diary', tint: '#EEF0F3', ink: '#4A5059' };
}

const norm = (s: string) => s.toLowerCase().replace(/\s*\(.*?\)\s*/g, ' ').trim();

/** How often a food shows up in the diary. */
export function frequency(name: string, meals: MealEntry[], now = new Date()) {
  const n = norm(name);
  const hits = meals.filter((m) => m.items.some((i) => norm(i.name) === n));
  const ago = (iso: string) => (now.getTime() - Date.parse(iso)) / 86400000;
  const week = hits.filter((m) => ago(m.at) < 7);
  const month = hits.filter((m) => ago(m.at) < 30);
  const todayStr = now.toDateString();
  const today = hits.filter((m) => new Date(m.at).toDateString() === todayStr);
  const hours = month.map((m) => new Date(m.at).getHours() + new Date(m.at).getMinutes() / 60).sort((a, b) => a - b);
  const usual = hours.length >= 3 ? hours[Math.floor(hours.length / 2)] : null;
  // Which of the last 7 days had it, oldest first.
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now); d.setDate(d.getDate() - (6 - i));
    return { label: d.toLocaleDateString('en-IN', { weekday: 'narrow' }), had: hits.some((m) => new Date(m.at).toDateString() === d.toDateString()) };
  });
  return { today: today.length, week: week.length, month: month.length, usualHour: usual, days };
}

export const hourLabel = (h: number) => {
  const hh = Math.floor(h);
  const mm = Math.round((h - hh) * 60 / 15) * 15;
  return new Date(2000, 0, 1, hh, mm % 60).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
};

export type Advice = { tone: 'good' | 'tip' | 'warn'; title: string; body: string };

const CAFFEINE = /\b(chai|tea|coffee)\b/i;
const HERBAL = /\b(green tea|herbal|kadha|tulsi|chamomile)\b/i;
const FRIED = /\b(samosa|kachori|pakora|pakoda|bhaji|vada|bonda|puri|bhatura|jalebi|chips|namkeen|bhujia|mixture|fries)\b/i;
const SWEET = /\b(gulab|halwa|kheer|ladoo|laddu|barfi|jalebi|rasgulla|payasam|rasmalai|sweet|mithai|peda|ice cream|kulfi|cake|pastry)\b/i;
const SALTY = /\b(pickle|achaar|achar|papad|namkeen|bhujia|mixture|chips|instant noodles|maggi|sauce|salted)\b/i;
const HEAVY_CARB = /\b(rice|biryani|pulao|paratha|naan|puri|bhatura)\b/i;

/** Advice for one food eaten at a given time, using what else was logged. */
export function adviceFor(name: string, at: Date, meals: MealEntry[], profile: Profile): Advice[] {
  const out: Advice[] = [];
  const h = at.getHours() + at.getMinutes() / 60;
  const f = frequency(name, meals, at);
  const sameDay = meals.filter((m) => new Date(m.at).toDateString() === at.toDateString());
  const eatenBefore = sameDay.some((m) => Date.parse(m.at) < at.getTime() && m.items.some((i) => !CAFFEINE.test(i.name)));

  if (CAFFEINE.test(name) && !HERBAL.test(name)) {
    if (h >= 16) {
      out.push({ tone: 'warn', title: 'Late caffeine', body: `At ${hourLabel(h)}, the caffeine in ${/coffee/i.test(name) ? 'coffee' : 'chai'} can still be working at bedtime: it lasts 5 to 6 hours in the body and can make it harder to fall asleep and sleep deeply. After 4 pm, try ginger-tulsi kadha, haldi milk or plain warm water with lemon.` });
    } else if (h < 10 && !eatenBefore) {
      out.push({ tone: 'tip', title: 'On an empty stomach', body: 'Chai first thing in the morning, before any food, gives some people acidity. Have it with or after breakfast, or eat a few soaked almonds or a fruit first.' });
    } else {
      out.push({ tone: 'good', title: 'Good time for it', body: `${hourLabel(h)} is a sensible time for chai: early enough that the caffeine is gone by bedtime.` });
    }
    if (f.today >= 3) {
      out.push({ tone: 'warn', title: `Cup number ${f.today} today`, body: 'Two or three cups a day is fine for most adults. More than that adds up in sugar and caffeine; make the next one half a cup, or switch to herbal tea.' });
    }
    if (/chai|tea/i.test(name)) {
      out.push({ tone: 'tip', title: 'Keep chai away from meals', body: 'Tea with or right after a meal lowers how much iron your body takes in from dal, greens and grains. Leave about an hour between lunch or dinner and your chai.' });
      out.push({ tone: 'tip', title: 'Go easy on sugar', body: 'Each teaspoon of sugar adds about 20 kcal. Two cups a day with 2 teaspoons each is roughly 80 kcal, about 2.5 kg a year. Cut to 1 teaspoon or try it unsweetened with extra elaichi.' });
    }
  }

  if (FRIED.test(name)) {
    out.push({ tone: h >= 17 ? 'warn' : 'tip', title: 'Deep fried', body: `Fried snacks soak up oil: one samosa or a plate of pakoras can be 250 to 350 kcal. ${h >= 17 ? 'In the evening they also sit heavy before dinner. ' : ''}Next time try roasted chana, makhana, sprouts chaat or a dhokla.` });
  }
  if (SWEET.test(name)) {
    out.push({ tone: f.week >= 4 ? 'warn' : 'tip', title: f.week >= 4 ? `Sweets ${f.week} times this week` : 'Something sweet', body: 'Enjoy it after a meal rather than on its own, so blood sugar rises more gently. Keep the portion to one piece; dates, fruit or a small bowl of curd with jaggery are lighter options.' });
  }
  if (HEAVY_CARB.test(name) && h >= 21) {
    out.push({ tone: 'tip', title: 'Late, heavy dinner', body: 'Rice or parathas after 9 pm can leave you feeling heavy and affect sleep. Try to finish dinner 2 to 3 hours before bed, and fill half the plate with sabzi or salad.' });
  }

  // What matters for the conditions this person told us about comes first.
  const c = profile.conditions ?? [];
  const own: Advice[] = [];
  if ((c.includes('diabetes') || c.includes('prediabetes')) && (SWEET.test(name) || HEAVY_CARB.test(name))) {
    own.push({ tone: SWEET.test(name) ? 'warn' : 'tip', title: 'For your blood sugar', body: SWEET.test(name) ? 'Sweets raise blood sugar fast. If you have one, keep it small, right after a meal with dal or curd, and walk for 10 minutes after.' : 'Eat the sabzi and dal first and the rice or bread last, and keep it to a quarter of the plate. A 10 minute walk after the meal lowers the peak.' });
  }
  if ((c.includes('bp') || c.includes('heart') || c.includes('kidney')) && SALTY.test(name)) {
    own.push({ tone: 'warn', title: 'A lot of salt', body: 'Pickle, papad and packaged snacks are among the saltiest foods, and salt raises blood pressure. Lemon, roasted jeera and coriander give taste without it.' });
  }
  if ((c.includes('cholesterol') || c.includes('heart')) && FRIED.test(name)) {
    own.push({ tone: 'warn', title: 'For your cholesterol', body: 'Deep frying, above all in reused oil or vanaspati, pushes up LDL cholesterol. Air-fried, roasted or steamed versions are the better choice.' });
  }
  if (c.includes('thyroid') && CAFFEINE.test(name) && h < 10) {
    own.push({ tone: 'tip', title: 'With thyroid medicine', body: 'Tea and coffee block some of a morning thyroid tablet. Wait 30 to 60 minutes after taking it.' });
  }
  if (profile.stage?.startsWith('preg') && CAFFEINE.test(name) && !HERBAL.test(name)) {
    own.push({ tone: f.today >= 3 ? 'warn' : 'tip', title: 'Caffeine in pregnancy', body: 'The usual advice is to stay under 200 mg of caffeine a day: about three small cups of chai, or one large coffee.' });
  }
  out.unshift(...own);

  if (profile.goal === 'lose' && out.length === 0) {
    out.push({ tone: 'good', title: 'Fits your plan', body: 'Logging every meal is the habit that matters most for losing weight. Keep it up.' });
  }
  if (out.length === 0) {
    out.push({ tone: 'good', title: 'Nicely done', body: 'Nothing to change here. Pair meals with some protein (dal, curd, paneer, egg) and vegetables to stay full for longer.' });
  }
  return out;
}

/** Advice about a whole meal entry: protein, size. */
export function mealAdvice(entry: MealEntry, targets: { kcal: number; proteinG: number }, profile?: Pick<Profile, 'conditions'>): Advice[] {
  const kcal = entry.items.reduce((a, i) => a + i.kcal, 0);
  const protein = entry.items.reduce((a, i) => a + i.proteinG, 0);
  const out: Advice[] = [];
  const main = entry.mealType === 'Lunch' || entry.mealType === 'Dinner' || entry.mealType === 'Breakfast';
  // With kidney disease more protein is not the goal.
  if (main && kcal > 250 && protein < 10 && !profile?.conditions?.includes('kidney')) {
    out.push({ tone: 'tip', title: 'Low on protein', body: `This meal has ${Math.round(protein)} g of protein. Aim for 15 to 25 g per main meal: add a katori of dal or curd, some paneer, an egg or a handful of sprouts.` });
  } else if (protein >= 20) {
    out.push({ tone: 'good', title: 'Good protein', body: `${Math.round(protein)} g of protein, about ${Math.round((protein / targets.proteinG) * 100)}% of your day. Protein keeps you full and protects muscle.` });
  }
  if (kcal > targets.kcal * 0.45) {
    out.push({ tone: 'warn', title: 'A big meal', body: `At ${Math.round(kcal)} kcal this is close to half of your ${targets.kcal} kcal day. Keep the next meal light.` });
  }
  return out;
}
