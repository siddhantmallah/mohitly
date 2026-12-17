// The body report: what the profile, diary, readings and band say together, sorted by what would help
// most. Every line uses a published cut-off (named in app/body.tsx) and the person's own averages. It
// is a screening guide for adults, not a diagnosis, and it never adds things up into an invented score.
import type { GlyphName } from '@/components/Glyphs';
import { bmi, bmiBand, healthyRange, idrs } from './body';
import { bmrKcal, computeTargets, expecting, fmt, maintenanceKcal, plannedPace, safeGoal, sumMeals, todayKey } from './nutrition';
import { analyze, hm } from './sleep';
import type { AppState } from './store';
import { sugarDay } from './sugar';

export type Status = 'good' | 'watch' | 'act';
export type Finding = {
  id: string; group: 'Body' | 'Food' | 'Heart and sugar' | 'Movement and sleep';
  glyph: GlyphName; title: string; value: string; status: Status; word: string;
  /** What it means, and what to do next. */
  text: string;
  /** How much acting on it matters compared with the others. */
  weight: number;
};
export type Missing = { title: string; why: string; href: string };
export type Assessment = {
  energy: { bmr: number; maintenance: number; plan: number; method: string; learned: boolean; pace: number };
  findings: Finding[];
  priorities: Finding[];
  missing: Missing[];
  basis: string[];
  /** Readings that need care now, not in a report. */
  urgent: string | null;
};

const DAY = 86_400_000;
const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
const keyAgo = (n: number, now: Date) => { const d = new Date(now); d.setDate(d.getDate() - n); return todayKey(d); };

/** Days that look fully logged: two or more different meals and at least 60% of resting needs. Half
 *  logged days would make anyone look like they eat too little. Today isn't over yet. */
export function completeDays(s: AppState, now: Date, span = 14) {
  const least = bmrKcal(s.profile) * 0.6;
  return Array.from({ length: span }, (_, i) => keyAgo(i + 1, now)).flatMap((key) => {
    const ms = s.meals.filter((m) => m.date === key);
    const t = sumMeals(ms);
    return new Set(ms.map((m) => m.mealType)).size >= 2 && t.kcal >= least ? [{ key, ...t, sugar: sugarDay(s.meals, key, s.chaiSugarTsp).sugar }] : [];
  });
}

/** kg a week from a straight line through the last 28 days of weigh-ins. */
function scaleTrend(s: AppState, now: Date) {
  const ws = s.vitals.filter((v) => v.type === 'weight' && now.getTime() - Date.parse(v.at) < 28 * DAY).sort((a, b) => a.at.localeCompare(b.at));
  if (ws.length < 3) return null;
  const t0 = Date.parse(ws[0].at);
  const xs = ws.map((v) => (Date.parse(v.at) - t0) / DAY), ys = ws.map((v) => v.value);
  if (xs.at(-1)! < 10) return null;
  const mx = avg(xs), my = avg(ys);
  const slope = xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0) / xs.reduce((a, x) => a + (x - mx) ** 2, 0);
  return { kgPerWeek: slope * 7, n: ws.length };
}

export function assess(s: AppState, now = new Date()): Assessment {
  const p = s.profile;
  const has = (...c: string[]) => c.some((x) => p.conditions?.includes(x as never));
  const t = computeTargets(p);
  const maintenance = maintenanceKcal(p);
  const out: Finding[] = [];
  const missing: Missing[] = [];
  const basis: string[] = [];
  const add = (f: Finding) => out.push(f);
  const carrying = p.stage === 'preg1' || p.stage === 'preg2';

  // ---- body ----
  const b = bmi(p.weightKg, p.heightCm), band = bmiBand(b), range = healthyRange(p.heightCm);
  if (!carrying) {
    const ok = band.label === 'Healthy';
    add({
      id: 'bmi', group: 'Body', glyph: 'scale', title: 'Weight for height', value: `BMI ${b.toFixed(1)}`, word: band.label,
      status: ok ? 'good' : band.label === 'Overweight' ? 'watch' : 'act', weight: 60,
      text: ok ? `You are inside the healthy range for your height, ${range.min} to ${range.max} kg.`
        : band.label === 'Underweight' ? `The healthy range for your height starts at ${range.min} kg. Add an extra snack with protein each day, and see a doctor if you lost weight without trying.`
        : `The healthy range for your height is ${range.min} to ${range.max} kg. Losing even 5% (${(p.weightKg * 0.05).toFixed(1)} kg) already improves blood sugar and blood pressure.`,
    });
    if (p.waistCm) {
      const r = p.waistCm / p.heightCm;
      add({
        id: 'waist', group: 'Body', glyph: 'target', title: 'Waist', value: `${p.waistCm} cm`, weight: 75,
        status: r < 0.5 ? 'good' : r < 0.6 ? 'watch' : 'act', word: r < 0.5 ? 'Healthy' : r < 0.6 ? 'Raised' : 'High',
        text: r < 0.5 ? 'Under half your height, which means little fat around the organs.'
          : `Keep it under half your height: ${Math.floor(p.heightCm / 2)} cm. Fat around the middle raises the risk of diabetes and heart disease more than weight alone, and South Asians carry more of it at the same weight. Walking after meals and more protein and fibre reduce it first.`,
      });
    } else missing.push({ title: 'Your waist', why: 'Says more about heart and diabetes risk than weight alone', href: '/profile?section=body' });
  }

  const trend = scaleTrend(s, now);
  const goal = safeGoal(p);
  if (trend && !expecting(p)) {
    const k = trend.kgPerWeek, abs = `${Math.abs(k).toFixed(1)} kg a week`;
    const fast = k < -0.01 * p.weightKg;
    const fine = goal === 'lose' ? k <= -0.15 && !fast : goal === 'gain' ? k >= 0.1 && k <= 0.6 : Math.abs(k) < 0.25;
    add({
      id: 'trend', group: 'Body', glyph: 'trend', title: 'Weight trend', value: Math.abs(k) < 0.05 ? 'Steady' : `${k < 0 ? '−' : '+'}${abs}`, weight: fast ? 80 : 58,
      status: fine ? 'good' : 'watch', word: fine ? 'On track' : fast ? 'Too fast' : 'Off plan',
      text: fine ? `The line through your last ${trend.n} weigh-ins matches your goal.`
        : fast ? 'Losing more than 1% of your weight a week costs muscle. Eat closer to your target and keep protein up.'
        : goal === 'lose' ? 'Your weight is not coming down yet. Check that oil, chai and snacks are logged, then open the weekly check-in to correct your target.'
        : goal === 'gain' ? 'Your weight is not going up as planned. Add 200 to 300 kcal a day, for example milk with nuts.'
        : 'Your weight is drifting away from steady. The weekly check-in can correct your target.',
    });
  }
  const weighed = s.vitals.filter((v) => v.type === 'weight' && now.getTime() - Date.parse(v.at) < 28 * DAY).length;
  if (weighed < 3) missing.push({ title: 'A weigh-in each week', why: 'Three or more show the real trend and tune your calories', href: '/add-record?kind=weight' });

  // ---- food ----
  const days = completeDays(s, now);
  if (days.length >= 4) {
    basis.push(`${days.length} fully logged days`);
    const kcal = avg(days.map((d) => d.kcal)), protein = avg(days.map((d) => d.proteinG)), fibre = avg(days.map((d) => d.fiberG)), sugar = avg(days.map((d) => d.sugar));
    const r = kcal / t.kcal;
    // Nobody who is up and about keeps going on less than they burn at rest, so meals are missing.
    const gaps = kcal < bmrKcal(p) * 0.85;
    add({
      id: 'kcal', group: 'Food', glyph: 'diary', title: 'Calories', value: `${fmt(kcal)} a day`, weight: gaps ? 50 : 62,
      status: !gaps && Math.abs(r - 1) <= 0.1 ? 'good' : r > 1.25 ? 'act' : 'watch', word: gaps ? 'Looks incomplete' : Math.abs(r - 1) <= 0.1 ? 'On target' : r > 1 ? 'Above plan' : 'Below plan',
      text: gaps ? `This is less than your body burns at rest (${fmt(bmrKcal(p))}), so some food is probably not logged. Chai, cooking oil and bites between meals are missed most often.`
        : Math.abs(r - 1) <= 0.1 ? `Within 10% of your ${fmt(t.kcal)} target.`
        : r > 1 ? `${fmt(kcal - t.kcal)} over your ${fmt(t.kcal)} target. One less roti and one spoon less oil a day is about 160 kcal.`
        : `${fmt(t.kcal - kcal)} under your ${fmt(t.kcal)} target. Eating far below plan makes it hard to keep muscle and to stick with it.`,
    });
    const pr = protein / t.proteinG;
    add({
      id: 'protein', group: 'Food', glyph: 'dumbbell', title: 'Protein', value: `${Math.round(protein)} g a day`, weight: 55,
      status: pr >= 0.9 ? 'good' : pr >= 0.7 ? 'watch' : 'act', word: pr >= 0.9 ? 'Enough' : pr >= 0.7 ? 'A bit low' : 'Low',
      text: has('kidney') ? `Your target is ${t.proteinG} g because of your kidneys. Follow your doctor's number if it differs.`
        : pr >= 0.9 ? `Close to or above your ${t.proteinG} g target. It keeps you full and protects muscle.`
        : `Your target is ${t.proteinG} g. ${Math.round(t.proteinG - protein)} g more is about ${proteinIdea(p.diet, p.avoid, t.proteinG - protein)}.`,
    });
    const fr = fibre / t.fiberG;
    add({
      id: 'fibre', group: 'Food', glyph: 'apple', title: 'Fibre', value: `${Math.round(fibre)} g a day`, weight: 42,
      status: fr >= 0.9 ? 'good' : fr >= 0.6 ? 'watch' : 'act', word: fr >= 0.9 ? 'Enough' : fr >= 0.6 ? 'A bit low' : 'Low',
      text: fr >= 0.9 ? 'Good for your gut, cholesterol and steady blood sugar.' : `Aim for ${t.fiberG} g. A bowl of sabzi at two meals, one whole fruit and dal with its skin add about 12 g.`,
    });
    add({
      id: 'sugar', group: 'Food', glyph: 'cup', title: 'Added sugar', value: `${Math.round(sugar)} g a day`, weight: has('diabetes', 'prediabetes', 'pcos') ? 70 : 48,
      status: sugar <= 25 ? 'good' : sugar <= 50 ? 'watch' : 'act', word: sugar <= 25 ? 'Low' : sugar <= 50 ? 'Moderate' : 'High',
      text: sugar <= 25 ? 'Under the 25 g a day that the WHO calls ideal.' : `The WHO advises under 50 g and ideally under 25 g. Half a teaspoon less in each chai is the easiest cut.`,
    });
  } else missing.push({ title: `${4 - days.length} more full day${days.length === 3 ? '' : 's'} of food`, why: 'Log at least two meals a day to get your real averages', href: '/diary' });

  // ---- heart and sugar ----
  let urgent: string | null = null;
  const recent = (type: string, n: number) => s.vitals.filter((v) => v.type === type && now.getTime() - Date.parse(v.at) < n * DAY).sort((a, c) => a.at.localeCompare(c.at));
  const bps = [
    ...recent('bp', 90).map((v) => ({ sys: v.value, dia: v.value2 ?? 0, at: v.at })),
    ...Object.entries(s.health).filter(([k]) => k >= keyAgo(90, now)).flatMap(([, h]) => (h.bp ? [h.bp] : [])),
  ].filter((x, i, all) => x.dia > 0 && all.findIndex((y) => y.at === x.at) === i).sort((a, c) => a.at.localeCompare(c.at));
  if (bps.length) {
    const last = bps.slice(-6), sys = Math.round(avg(last.map((x) => x.sys))), dia = Math.round(avg(last.map((x) => x.dia)));
    const newest = bps.at(-1)!;
    if ((newest.sys >= 180 || newest.dia >= 120) && now.getTime() - Date.parse(newest.at) < 2 * DAY) urgent = `Your last blood pressure was ${newest.sys}/${newest.dia}. Rest for 5 minutes and measure again. If it is still this high, or you have chest pain, breathlessness, weakness or trouble seeing or speaking, get medical help now.`;
    const high = sys >= 140 || dia >= 90, mid = sys >= 120 || dia >= 80;
    basis.push(`${bps.length} blood pressure reading${bps.length === 1 ? '' : 's'}`);
    add({
      id: 'bp', group: 'Heart and sugar', glyph: 'bp', title: 'Blood pressure', value: `${sys}/${dia}`, weight: high ? 95 : 66,
      status: high ? 'act' : mid ? 'watch' : 'good', word: high ? 'High' : mid ? 'Elevated' : 'Normal',
      text: high ? `${last.length > 1 ? `The average of your last ${last.length} readings is` : 'This reading is'} 140/90 or above. ${last.length < 3 ? 'Measure on three different days, seated and rested, and' : 'Please'} show a doctor. Less salt, pickle and papad helps too.`
        : mid ? 'Above the ideal of 120/80. Less salt, a daily walk and better sleep usually bring it down. Measure again every few weeks.'
        : has('bp') ? 'In the normal range. If you take medicine for it, keep taking it: this shows it works.' : 'In the normal range.',
    });
  } else missing.push({ title: 'A blood pressure reading', why: 'High pressure has no symptoms: about one in four adults in India has it', href: '/add-record?kind=bp' });

  const sugars = recent('glucose', 120);
  if (sugars.length) {
    const v = sugars.at(-1)!.value;
    const known = has('diabetes');
    if (v < 54 || v >= 300) urgent ??= `Your last blood sugar was ${v} mg/dL. ${v < 54 ? 'That is very low: take 3 teaspoons of sugar or a glass of juice now, and measure again after 15 minutes.' : 'That is very high: drink water, measure again and call your doctor today.'}`;
    add({
      id: 'glucose', group: 'Heart and sugar', glyph: 'sugar', title: 'Blood sugar', value: `${v} mg/dL`, weight: 90,
      status: v >= 200 || v < 70 ? 'act' : v >= 126 && !known ? 'act' : v >= 100 && !known ? 'watch' : v >= 180 ? 'watch' : 'good',
      word: v < 70 ? 'Low' : v >= 200 ? 'High' : v >= 126 && !known ? 'Check if fasting' : v >= 100 && !known ? 'Fine after food' : v >= 180 ? 'Above target' : 'In range',
      text: v < 70 ? 'Below 70 is low. If you take diabetes medicine, tell your doctor about this reading.'
        : known ? 'Usual targets are 80 to 130 before meals and under 180 two hours after. Use the targets your doctor gave you.'
        : v >= 200 ? 'At or above 200 at any time of day needs a lab test: ask for fasting sugar and HbA1c.'
        : v >= 126 ? 'Normal within two hours of a meal. If you had not eaten for 8 hours, it is in the diabetes range and needs a lab test.'
        : v >= 100 ? 'Normal after a meal. If you had not eaten for 8 hours, it is in the prediabetes range (100 to 125).' : 'Normal, whether before or after food.',
    });
  }

  const risk = idrs(p);
  if (risk && !has('diabetes', 'prediabetes') && !carrying) {
    add({
      id: 'idrs', group: 'Heart and sugar', glyph: 'shield', title: 'Diabetes risk', value: `${risk.score} of 100`, weight: risk.score >= 60 ? 78 : 45,
      status: risk.score >= 60 ? 'act' : risk.score >= 30 ? 'watch' : 'good', word: risk.score >= 60 ? 'High risk' : risk.score >= 30 ? 'Moderate' : 'Low risk',
      text: risk.score < 30 ? 'Low on the Indian Diabetes Risk Score.'
        : `${risk.score >= 60 ? 'At 60 or more, the Indian Diabetes Risk Score advises a blood sugar test. ' : 'From the Indian Diabetes Risk Score. '}${risk.change > 0 ? `${risk.change} of your ${risk.score} points come from waist and exercise, which you can change.` : 'Your points come from age and family, so a yearly sugar test matters most.'}`,
    });
  } else if (!risk && !has('diabetes', 'prediabetes') && !carrying && p.waistCm) missing.push({ title: 'Work, exercise and family history', why: 'Completes your diabetes risk score', href: '/profile?section=health' });

  const rhrs = (from: number, to: number) => Array.from({ length: to - from }, (_, i) => s.health[keyAgo(from + i, now)]?.restingHr).filter((x): x is number => !!x);
  const rhrNow = rhrs(0, 7), rhrBase = rhrs(7, 28);
  if (rhrNow.length >= 3) {
    const v = Math.round(avg(rhrNow)), base = rhrBase.length >= 7 ? median(rhrBase) : null;
    const up = base != null && v - base >= 5;
    add({
      id: 'rhr', group: 'Heart and sugar', glyph: 'heart', title: 'Resting heart rate', value: `${v} bpm`, weight: 52,
      status: v > 100 ? 'act' : v > 90 || up ? 'watch' : 'good', word: v > 100 ? 'High' : up ? 'Higher than usual' : v > 90 ? 'A bit high' : 'Normal',
      text: v > 100 ? 'An average above 100 at rest is worth showing a doctor.'
        : up ? `${v - base!} above your usual ${base}. Poor sleep, stress, alcohol or a coming cold are common reasons. Take it easier until it settles.`
        : v > 90 ? 'Normal is 60 to 100, and fitter hearts sit lower. Regular brisk walking brings it down within weeks.'
        : `${base != null ? `Steady against your usual ${base}. ` : ''}Lower usually means fitter.`,
    });
  }
  if (p.smokes) add({ id: 'smoke', group: 'Heart and sugar', glyph: 'lungs', title: 'Smoking or tobacco', value: 'Yes', status: 'act', word: 'Biggest win', weight: 88, text: 'Nothing else in this report would help your heart and lungs as much as stopping. The national quitline is free: 1800 11 2356.' });

  // ---- movement and sleep ----
  const steps = Array.from({ length: 14 }, (_, i) => s.health[keyAgo(i + 1, now)]?.steps).filter((x): x is number => x != null && x > 0);
  if (steps.length >= 4) {
    const v = Math.round(avg(steps));
    basis.push(`${steps.length} days of steps`);
    add({
      id: 'steps', group: 'Movement and sleep', glyph: 'steps', title: 'Steps', value: `${fmt(v)} a day`, weight: 57,
      status: v >= 7000 ? 'good' : v >= 4500 ? 'watch' : 'act', word: v >= 7000 ? 'Active' : v >= 4500 ? 'Getting there' : 'Low',
      text: v >= 7000 ? 'Most of the health benefit of walking is reached at about 7,000 steps a day.' : `Most of the benefit is reached at about 7,000. A ${Math.round(Math.min(7000 - v, 3000) / 100)} minute walk a day closes ${7000 - v <= 3000 ? 'the gap' : 'a good part of the gap'}, ideally after dinner.`,
    });
  } else missing.push({ title: 'Steps from a band or phone', why: 'Shows how active your days really are', href: '/devices' });

  if (p.work && p.workouts != null) {
    const min = p.workouts * (p.workoutMin ?? 45) * (p.workoutKind === 'hard' ? 2 : p.workoutKind === 'light' ? 0.5 : 1);
    add({
      id: 'exercise', group: 'Movement and sleep', glyph: 'run', title: 'Exercise', value: p.workouts ? `${p.workouts} × ${p.workoutMin ?? 45} min` : 'None yet', weight: 56,
      status: min >= 150 ? 'good' : 'watch', word: min >= 150 ? 'Enough' : min > 0 ? 'A bit low' : 'None',
      text: min >= 150 ? 'Meets the WHO advice of 150 minutes of moderate effort a week. Two strength sessions among them protect muscle and bone.'
        : `The WHO advises 150 minutes of moderate effort a week, like brisk walking. ${min > 0 ? `You are at about ${Math.round(min)}.` : 'Start with 10 minutes after lunch and dinner.'}`,
    });
  } else missing.push({ title: 'Your work and workouts', why: 'Makes your calorie target noticeably more accurate', href: '/profile?section=activity' });

  const nights = Object.values(s.sleep).filter((n) => n.date > keyAgo(14, now)).sort((a, c) => a.date.localeCompare(c.date));
  if (nights.length >= 4) {
    const as = nights.map((n) => analyze(n, nights));
    const h = avg(as.map((a) => a.asleep));
    const mids = as.map((a) => (a.bedMin + a.wakeMin) / 2), spread = Math.sqrt(avg(mids.map((m) => (m - avg(mids)) ** 2)));
    basis.push(`${nights.length} nights`);
    add({
      id: 'sleep', group: 'Movement and sleep', glyph: 'moon', title: 'Sleep', value: hm(h), weight: 64,
      status: h >= 420 && h <= 540 ? 'good' : h < 360 ? 'act' : 'watch', word: h < 360 ? 'Too short' : h < 420 ? 'A bit short' : h > 540 ? 'Long' : 'Healthy',
      text: h < 420 ? `Adults need 7 to 9 hours. Short nights raise hunger the next day, which makes every food goal harder. Try going to bed ${Math.min(60, Math.max(15, Math.round((420 - h) / 15) * 15))} minutes earlier.`
        : h > 540 ? 'More than 9 hours on most nights can be a sign of poor sleep or illness. Mention it to a doctor if you still feel tired.' : 'In the 7 to 9 hours adults need.',
    });
    if (spread > 60) add({ id: 'regular', group: 'Movement and sleep', glyph: 'hourglass', title: 'Sleep times', value: `± ${Math.round(spread)} min`, status: 'watch', word: 'Irregular', weight: 40, text: 'Your nights shift by more than an hour. A fixed wake-up time, weekends included, is the simplest fix.' });
  } else missing.push({ title: 'A few nights of sleep', why: 'Sleep changes hunger, blood pressure and recovery', href: '/sleep' });

  const rank = { act: 2, watch: 1, good: 0 };
  return {
    energy: {
      bmr: Math.round(bmrKcal(p) / 10) * 10, maintenance: Math.round(maintenance / 10) * 10, plan: t.kcal, learned: !!p.learnedKcal, pace: plannedPace(p),
      method: p.bodyFatPct ? 'Katch-McArdle, from your body fat' : 'Mifflin-St Jeor, from your age, height and weight',
    },
    findings: out,
    priorities: out.filter((f) => f.status !== 'good').sort((a, c) => rank[c.status] * 30 + c.weight - (rank[a.status] * 30 + a.weight)).slice(0, 3),
    missing, basis, urgent,
  };
}

function proteinIdea(diet: AppState['profile']['diet'], avoid: AppState['profile']['avoid'], gap: number) {
  const dairy = !avoid?.includes('dairy') && diet !== 'vegan';
  const small = gap < 18;
  if (diet === 'nonveg') return small ? 'two eggs, or 60 g of chicken' : '100 g of chicken or fish';
  if (diet === 'egg') return small ? 'two eggs' : 'two eggs and a bowl of dal';
  if (dairy) return small ? '80 g of paneer, or two bowls of dal' : '100 g of paneer and a bowl of dal';
  return small ? '30 g of soya chunks, or two bowls of dal' : '30 g of soya chunks and a bowl of dal';
}
