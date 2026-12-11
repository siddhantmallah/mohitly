// Snap & Count, entirely on the phone: no server, no internet, no account.
//
// The photo is cut into overlapping tiles. An image model (SigLIP, 8-bit, bundled with the app)
// turns each tile into an embedding, which is compared with the embedding of every dish name. Those
// dish embeddings were computed once on a computer (ai-server/scripts/export_phone_model.py) and
// ship in dishModel.json, so the phone only runs the image half of the model.
import { Asset } from 'expo-asset';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import jpeg from 'jpeg-js';
import type { InferenceSession } from 'onnxruntime-react-native';
import MODEL from '@/data/dishModel.json';

export type Per100g = { kcal: number; proteinG: number; carbsG: number; fatG: number; fiberG: number };

export type DishOption = { name: string; code: string; per100g: Per100g; portionGrams: number; portionLabel: string; pieceGrams: number | null; unit: string | null };

export type DetectedItem = {
  name: string;
  cuisine: string;
  confidence: number;
  portionGrams: number;
  portionLabel: string;
  /** Weight of one piece for countable dishes (roti, idli, samosa), else null. */
  pieceGrams: number | null;
  /** The piece's name, e.g. "chapati", else null. */
  unit: string | null;
  portionReasoning: string;
  nutritionSource: 'database';
  foodCode: string;
  per100g: Per100g;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  box: { x: number; y: number; width: number; height: number };
  alternatives: string[];
  /** The next-closest dishes, with nutrition, so the user can swap a wrong guess. */
  options: DishOption[];
};

export type MealAnalysis = {
  isFood: boolean;
  image: { width: number; height: number };
  items: DetectedItem[];
  totals: { kcal: number; proteinG: number; carbsG: number; fatG: number; fiberG: number };
  /** How long the model took on the phone, in milliseconds. */
  ms: number;
  hiddenCalorieNotes: string[];
};

type Dish = (typeof MODEL.dishes)[number];

const SIDE = 224; // the model's input size
const GRID = 3; // 3 x 3 overlapping tiles, plus the whole photo
const MIN_CONFIDENCE = 0.25; // weaker guesses are left out (the top dish is always kept)
const MAX_ITEMS = 6;
const N_FOOD = MODEL.dishes.length;
const DIM = MODEL.embeddings[0].length;
const EMB = Float32Array.from(MODEL.embeddings.flat());

// ---- model loading ---------------------------------------------------------------------------

let session: Promise<InferenceSession> | null = null;
type Ort = typeof import('onnxruntime-react-native');
let ort: Ort | null = null;

/** The model runtime is a native module. Load it only when needed, so a problem with it shows up
 *  as a message on the Snap screen instead of closing the app. */
function runtime(): Ort {
  if (!ort) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports -- loaded lazily on purpose
      ort = require('onnxruntime-react-native') as Ort;
    } catch {
      throw new Error('Snap & Count is not available in this build of the app.');
    }
  }
  return ort;
}

/** Load the model (about 1-3 s, once per app start). Called when the camera opens so it is ready
 *  by the time the photo is taken. */
export function warmUp() {
  if (!session) {
    session = (async () => {
      const { InferenceSession } = runtime();
      // eslint-disable-next-line @typescript-eslint/no-require-imports -- Metro bundles assets through require()
      const [asset] = await Asset.loadAsync(require('../../assets/models/siglip_vision_int8.onnx'));
      if (!asset.localUri) throw new Error('The food model is missing from this build.');
      return InferenceSession.create(asset.localUri);
    })();
    session.catch(() => { session = null; }); // allow a retry
  }
  return session;
}

// ---- photo ----------------------------------------------------------------------------------

// 1280 px on the long edge is plenty for the tiles and keeps the work small.
const MAX_EDGE = 1280;

export async function prepareImage(uri: string, width: number, height: number) {
  const ctx = ImageManipulator.manipulate(uri);
  if (Math.max(width, height) > MAX_EDGE) {
    ctx.resize(width >= height ? { width: MAX_EDGE, height: null } : { width: null, height: MAX_EDGE });
  }
  const rendered = await ctx.renderAsync();
  const out = await rendered.saveAsync({ format: SaveFormat.JPEG, compress: 0.9 });
  return { uri: out.uri, width: out.width, height: out.height };
}

type Box = [number, number, number, number]; // x0, y0, x1, y1

function tiles(W: number, H: number): Box[] {
  const out: Box[] = [[0, 0, W, H]];
  const cw = (W * 2) / (GRID + 1);
  const ch = (H * 2) / (GRID + 1); // neighbours overlap by half
  for (let r = 0; r < GRID; r++) {
    for (let c = 0; c < GRID; c++) {
      const x = (c * cw) / 2;
      const y = (r * ch) / 2;
      out.push([Math.round(x), Math.round(y), Math.round(Math.min(W, x + cw)), Math.round(Math.min(H, y + ch))]);
    }
  }
  return out;
}

function base64ToBytes(b64: string) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

/** One tile, cropped and squashed to 224 x 224, written into `out` as CHW floats in [-1, 1]. */
async function tilePixels(uri: string, b: Box, out: Float32Array, offset: number) {
  const ctx = ImageManipulator.manipulate(uri);
  ctx.crop({ originX: b[0], originY: b[1], width: b[2] - b[0], height: b[3] - b[1] }).resize({ width: SIDE, height: SIDE });
  const rendered = await ctx.renderAsync();
  const saved = await rendered.saveAsync({ format: SaveFormat.JPEG, compress: 1, base64: true });
  if (!saved.base64) throw new Error('Could not read the photo');
  // jpeg-js decodes in plain JavaScript; at 224 x 224 that takes a few milliseconds.
  const img = jpeg.decode(base64ToBytes(saved.base64), { useTArray: true, formatAsRGBA: true }).data;
  const plane = SIDE * SIDE;
  for (let i = 0; i < plane; i++) {
    out[offset + i] = img[i * 4] / 127.5 - 1;
    out[offset + plane + i] = img[i * 4 + 1] / 127.5 - 1;
    out[offset + 2 * plane + i] = img[i * 4 + 2] / 127.5 - 1;
  }
}

// ---- scoring ---------------------------------------------------------------------------------

/** Probabilities over every label (dishes first, then non-food) for one embedding. */
function probs(emb: Float32Array, row: number) {
  const n = MODEL.embeddings.length;
  const logits = new Float32Array(n);
  let max = -Infinity;
  for (let k = 0; k < n; k++) {
    let dot = 0;
    for (let d = 0; d < DIM; d++) dot += emb[row * DIM + d] * EMB[k * DIM + d];
    logits[k] = dot * MODEL.logitScale + MODEL.logitBias;
    if (logits[k] > max) max = logits[k];
  }
  let sum = 0;
  for (let k = 0; k < n; k++) { logits[k] = Math.exp(logits[k] - max); sum += logits[k]; }
  for (let k = 0; k < n; k++) logits[k] /= sum;
  return logits;
}

const argmax = (p: Float32Array) => p.reduce((best, v, i) => (v > p[best] ? i : best), 0);

/** Probabilities over dishes only. */
function foodOnly(p: Float32Array) {
  const f = p.slice(0, N_FOOD);
  const s = f.reduce((a, b) => a + b, 0) || 1;
  return f.map((v) => v / s);
}

// ---- result ----------------------------------------------------------------------------------

function nutrition(per100g: Per100g, grams: number) {
  const f = grams / 100;
  const r1 = (v: number) => Math.round(v * f * 10) / 10;
  return { kcal: Math.round(per100g.kcal * f), proteinG: r1(per100g.proteinG), carbsG: r1(per100g.carbsG), fatG: r1(per100g.fatG), fiberG: r1(per100g.fiberG) };
}

function option(d: Dish): DishOption {
  return { name: d.name, code: d.code, per100g: d.per100g, portionGrams: d.portionGrams, portionLabel: d.portionLabel, pieceGrams: d.unit ? d.portionGrams : null, unit: d.unit };
}

function item(p: Float32Array, b: Box): DetectedItem {
  const order = Array.from(p.keys()).sort((a, z) => p[z] - p[a]);
  const d = MODEL.dishes[order[0]];
  return {
    name: d.name,
    cuisine: 'Indian',
    confidence: Math.round(p[order[0]] * 1000) / 1000,
    portionGrams: d.portionGrams,
    portionLabel: d.unit ? `1 ${d.unit}` : d.portionLabel,
    pieceGrams: d.unit ? d.portionGrams : null,
    unit: d.unit,
    portionReasoning: `${d.portionNote} Nutrition from INDB: ${d.foodName}.`,
    nutritionSource: 'database',
    foodCode: d.code,
    per100g: d.per100g,
    ...nutrition(d.per100g, d.portionGrams),
    box: { x: b[0], y: b[1], width: b[2] - b[0], height: b[3] - b[1] },
    alternatives: order.slice(1, 4).filter((i) => p[i] >= 0.05).map((i) => MODEL.dishes[i].name),
    options: order.slice(1, 4).map((i) => option(MODEL.dishes[i])),
  };
}

function totals(items: DetectedItem[]) {
  const sum = (k: 'kcal' | 'proteinG' | 'carbsG' | 'fatG' | 'fiberG') => Math.round(items.reduce((a, i) => a + i[k], 0) * 10) / 10;
  return { kcal: sum('kcal'), proteinG: sum('proteinG'), carbsG: sum('carbsG'), fatG: sum('fatG'), fiberG: sum('fiberG') };
}

export async function analyzeMeal(img: { uri: string; width: number; height: number }): Promise<MealAnalysis> {
  const model = await warmUp();
  const t0 = Date.now();
  const W = img.width;
  const H = img.height;
  const boxes = tiles(W, H);
  const pixels = new Float32Array(boxes.length * 3 * SIDE * SIDE);
  await Promise.all(boxes.map((b, i) => tilePixels(img.uri, b, pixels, i * 3 * SIDE * SIDE)));
  const out = await model.run({ pixel_values: new (runtime().Tensor)('float32', pixels, [boxes.length, 3, SIDE, SIDE]) });
  const emb = out.embedding.data as Float32Array;

  // Each tile votes for its best dish; a dish seen in several tiles keeps its strongest vote and
  // the area covering all of them.
  const best = new Map<number, { p: Float32Array; conf: number; box: Box }>();
  for (let t = 1; t < boxes.length; t++) {
    const all = probs(emb, t);
    if (argmax(all) >= N_FOOD) continue; // plate, cutlery, table...
    const p = foodOnly(all);
    const top = argmax(p);
    const prev = best.get(top);
    const b = boxes[t];
    if (!prev) best.set(top, { p, conf: p[top], box: b });
    else {
      const box: Box = [Math.min(prev.box[0], b[0]), Math.min(prev.box[1], b[1]), Math.max(prev.box[2], b[2]), Math.max(prev.box[3], b[3])];
      best.set(top, p[top] > prev.conf ? { p, conf: p[top], box } : { ...prev, box });
    }
  }

  let found = [...best.values()].sort((a, z) => z.conf - a.conf);
  found = found.filter((f, i) => i === 0 || f.conf >= MIN_CONFIDENCE).slice(0, MAX_ITEMS);

  if (found.length === 0) {
    const whole = probs(emb, 0);
    if (argmax(whole) >= N_FOOD) {
      return { isFood: false, image: { width: W, height: H }, items: [], totals: totals([]), hiddenCalorieNotes: [], ms: Date.now() - t0 };
    }
    const p = foodOnly(whole);
    found = [{ p, conf: p[argmax(p)], box: boxes[0] }];
  }

  const items = found.map((f) => item(f.p, f.box)).sort((a, z) => z.kcal - a.kcal);
  const notes = items
    .filter((i) => MODEL.dishes.find((d) => d.name === i.name)?.suspect)
    .map((i) => `INDB's figure for ${i.name.toLowerCase()} counts all the frying oil as eaten, so it may read high.`);
  return { isFood: true, image: { width: W, height: H }, items, totals: totals(items), hiddenCalorieNotes: notes, ms: Date.now() - t0 };
}
