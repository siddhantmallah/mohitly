// Food icons, "how often" stats and time-of-day advice for logged meals. General guidance for
// healthy adults, not medical advice.
import type { MealEntry, Profile } from './types';

const ICONS: [RegExp, string][] = [
  [/\b(chai|tea|kadha)\b/i, '☕'],
  [/\bcoffee\b/i, '☕'],
  [/\b(lassi|chaas|buttermilk|milk|shake)\b/i, '🥛'],
  [/\bjuice\b/i, '🧃'],
  [/\b(biryani|pulao|fried rice)\b/i, '🍛'],
  [/\b(khichdi|poha|upma|dalia|porridge)\b/i, '🍲'],
  [/\brice\b/i, '🍚'],
  [/\b(roti|chapati|phulka|paratha|naan|kulcha|puri|bhatura|thepla|bhakri)\b/i, '🫓'],
  [/\b(dosa|uttapam|chilla|cheela|pancake|appam)\b/i, '🥞'],
  [/\b(idli|dhokla|idiyappam)\b/i, '🍙'],
  [/\b(samosa|kachori|momo|pakora|pakoda|bhaji|vada|bonda|cutlet)\b/i, '🥟'],
  [/\b(dal|daal|sambar|rasam|soup|kadhi)\b/i, '🥣'],
  [/\b(curd|dahi|raita|yogurt|shrikhand)\b/i, '🥣'],
  [/\b(egg|omelette|anda|bhurji)\b/i, '🥚'],
  [/\b(chicken|mutton|keema|kebab|kabab|tikka|tandoori|lamb|goat)\b/i, '🍗'],
  [/\b(fish|prawn|shrimp|crab|machli)\b/i, '🐟'],
  [/\bpaneer|tofu|cheese\b/i, '🧀'],
  [/\b(salad|sprouts|kosambari)\b/i, '🥗'],
  [/\b(gulab|halwa|kheer|ladoo|laddu|barfi|jalebi|rasgulla|payasam|rasmalai|sweet|mithai|peda|modak)\b/i, '🍮'],
  [/\b(ice cream|kulfi)\b/i, '🍨'],
  [/\b(cake|pastry|muffin)\b/i, '🍰'],
  [/\b(biscuit|cookie|rusk)\b/i, '🍪'],
  [/\bbanana\b/i, '🍌'], [/\bapple\b/i, '🍎'], [/\bmango\b/i, '🥭'], [/\b(orange|mosambi)\b/i, '🍊'], [/\bgrapes?\b/i, '🍇'],
  [/\b(papaya|guava|watermelon|melon|pineapple|fruit|pomegranate|chikoo)\b/i, '🍉'],
  [/\b(almond|peanut|cashew|walnut|nuts|makhana|chana|chickpea)\b/i, '🥜'],
  [/\b(bread|toast|sandwich|pav|bun)\b/i, '🍞'],
  [/\b(noodles|maggi|chowmein|pasta)\b/i, '🍜'],
  [/\bpizza\b/i, '🍕'], [/\bburger\b/i, '🍔'],
  [/\b(chips|namkeen|bhujia|mixture|fries)\b/i, '🍟'],
  [/\b(curry|masala|korma|sabzi|sabji|bhaji|aloo|gobi|bhindi|palak|matar|rajma|chole|chana)\b/i, '🍛'],
];

export function foodEmoji(name: string) {
  return ICONS.find(([re]) => re.test(name))?.[1] ?? '🍽️';
}

export const MEAL_EMOJI = { Breakfast: '🌅', Lunch: '☀️', Snacks: '🍪', Dinner: '🌙' } as const;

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

  if (profile.goal === 'lose' && out.length === 0) {
    out.push({ tone: 'good', title: 'Fits your plan', body: 'Logging every meal is the habit that matters most for losing weight. Keep it up.' });
  }
  if (out.length === 0) {
    out.push({ tone: 'good', title: 'Nicely done', body: 'Nothing to change here. Pair meals with some protein (dal, curd, paneer, egg) and vegetables to stay full for longer.' });
  }
  return out;
}

/** Advice about a whole meal entry: protein, size. */
export function mealAdvice(entry: MealEntry, targets: { kcal: number; proteinG: number }): Advice[] {
  const kcal = entry.items.reduce((a, i) => a + i.kcal, 0);
  const protein = entry.items.reduce((a, i) => a + i.proteinG, 0);
  const out: Advice[] = [];
  const main = entry.mealType === 'Lunch' || entry.mealType === 'Dinner' || entry.mealType === 'Breakfast';
  if (main && kcal > 250 && protein < 10) {
    out.push({ tone: 'tip', title: 'Low on protein', body: `This meal has ${Math.round(protein)} g of protein. Aim for 15 to 25 g per main meal: add a katori of dal or curd, some paneer, an egg or a handful of sprouts.` });
  } else if (protein >= 20) {
    out.push({ tone: 'good', title: 'Good protein', body: `${Math.round(protein)} g of protein, about ${Math.round((protein / targets.proteinG) * 100)}% of your day. Protein keeps you full and protects muscle.` });
  }
  if (kcal > targets.kcal * 0.45) {
    out.push({ tone: 'warn', title: 'A big meal', body: `At ${Math.round(kcal)} kcal this is close to half of your ${targets.kcal} kcal day. Keep the next meal light.` });
  }
  return out;
}
