import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { Directory, File, Paths } from 'expo-file-system';
import { useEffect, useMemo, useRef, useState } from 'react';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { ActivityIndicator, Platform, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { FoodThumb } from '@/components/FoodThumb';
import { Icon } from '@/components/Icon';
import { Lu } from '@/components/Lucide';
import { Button, Card, IconButton, Label, Row, T } from '@/components/ui';
import { analyzeMeal, prepareImage, warmUp, type DishOption, type MealAnalysis, type Per100g } from '@/lib/mealVision';
import { loggedAt, fmt, fromPer100g, mealTypeForNow, scaleItem, sumItems, todayKey } from '@/lib/nutrition';
import { newId, useStore } from '@/lib/store';
import type { FoodItem, MealType } from '@/lib/types';
import { closeModal } from '@/lib/nav';
import { portionChoices } from '@/lib/portions';
import { C } from '@/theme/tokens';

type Phase =
  | { kind: 'camera' }
  | { kind: 'analyzing'; uri: string; stage: string }
  | { kind: 'result'; uri: string; analysis: MealAnalysis }
  | { kind: 'error'; uri?: string; message: string };

const MEAL_TYPES: MealType[] = ['Breakfast', 'Lunch', 'Snacks', 'Dinner'];

type ResultItem = FoodItem & {
  confidence: number; label: string; alternatives: string[]; options: DishOption[]; per100g: Per100g; boxIdx: number;
  pieceGrams: number | null; unit: string | null;
};

export default function Snap() {
  const params = useLocalSearchParams<{ mealType?: MealType; date?: string }>();
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const camera = useRef<CameraView>(null);
  const [phase, setPhase] = useState<Phase>({ kind: 'camera' });
  const [sizeGuide, setSizeGuide] = useState(false);
  const { width: screenW } = useWindowDimensions();
  const [mealType, setMealType] = useState<MealType>(params.mealType ?? (mealTypeForNow() as MealType));

  const [pictureSize, setPictureSize] = useState<string>();
  useEffect(() => { warmUp().catch(() => {}); }, []); // errors show when a photo is taken

  /** Full-resolution photos (12-50 MP) are slow to save, decode and shrink. The models only use
   *  about 1280 px, so ask the camera for the smallest size at least that big. */
  async function chooseSize() {
    try {
      const sizes = (await camera.current?.getAvailablePictureSizesAsync()) ?? [];
      const parsed = sizes
        .map((s) => { const m = /^(\d+)x(\d+)$/.exec(s); return m ? { s, long: Math.max(+m[1], +m[2]), short: Math.min(+m[1], +m[2]) } : null; })
        .filter((x): x is { s: string; long: number; short: number } => !!x && x.long >= 1280);
      // Prefer 4:3 (the full sensor) over cropped 16:9.
      parsed.sort((a, b) => Number(Math.abs(b.long / b.short - 4 / 3) < 0.05) - Number(Math.abs(a.long / a.short - 4 / 3) < 0.05) || a.long - b.long);
      if (parsed[0]) setPictureSize(parsed[0].s);
    } catch {
      // keep the camera default
    }
  }

  async function run(uri: string, width: number, height: number) {
    const t0 = Date.now();
    setPhase({ kind: 'analyzing', uri, stage: 'Preparing the photo' });
    try {
      const img = await prepareImage(uri, width, height);
      const t1 = Date.now();
      setPhase({ kind: 'analyzing', uri, stage: 'Finding each dish and its portion' });
      const analysis = await analyzeMeal(img);
      if (__DEV__) console.log(`[snap] prepare ${t1 - t0} ms, model ${analysis.ms} ms (total ${Date.now() - t1} ms), photo ${img.width}x${img.height}`);
      if (!analysis.isFood || analysis.items.length === 0) {
        setPhase({ kind: 'error', uri: img.uri, message: 'No food found in this photo. Try again with the whole plate in view.' });
        return;
      }
      if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setPhase({ kind: 'result', uri: img.uri, analysis });
    } catch (e) {
      setPhase({ kind: 'error', uri, message: e instanceof Error ? e.message : 'Something went wrong' });
    }
  }

  async function capture() {
    try {
      const photo = await camera.current?.takePictureAsync({ quality: 0.8 });
      if (photo) run(photo.uri, photo.width, photo.height);
    } catch {
      setPhase({ kind: 'error', message: 'The camera did not take the photo. Try again, or choose one from the gallery.' });
    }
  }

  async function pick() {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
    const a = res.assets?.[0];
    if (!res.canceled && a) run(a.uri, a.width, a.height);
  }

  if (phase.kind === 'result') {
    return <Result uri={phase.uri} analysis={phase.analysis} mealType={mealType} setMealType={setMealType} date={params.date} onRetake={() => setPhase({ kind: 'camera' })} />;
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      {phase.kind === 'camera' && permission?.granted && (
        <CameraView ref={camera} style={{ flex: 1 }} facing="back" pictureSize={pictureSize} onCameraReady={chooseSize} />
      )}
      {phase.kind !== 'camera' && phase.uri && (
        <Image source={{ uri: phase.uri }} style={{ flex: 1 }} contentFit="cover" />
      )}

      {/* framing guide, with optional size rings for a katori and a roti at arm's length */}
      {phase.kind === 'camera' && permission?.granted && (
        <View pointerEvents="none" style={{ position: 'absolute', left: 32, right: 32, top: '22%', aspectRatio: 1, borderRadius: 28, borderWidth: 2, borderColor: C.lime, opacity: 0.85, alignItems: 'center', justifyContent: 'center' }}>
          {sizeGuide && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
              {[['1 katori', 0.26], ['1 roti', 0.43]].map(([l, f]) => (
                <View key={l as string} style={{ alignItems: 'center', gap: 6 }}>
                  <View style={{ width: (screenW - 64) * (f as number), aspectRatio: 1, borderRadius: 999, borderWidth: 2, borderStyle: 'dashed', borderColor: '#fff' }} />
                  <View style={{ backgroundColor: 'rgba(15,16,18,.7)', borderRadius: 8, paddingHorizontal: 7, paddingVertical: 3 }}>
                    <T w="bold" size={11} color="#fff">{l as string}</T>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>
      )}
      {phase.kind === 'camera' && permission?.granted && sizeGuide && (
        <View pointerEvents="none" style={{ position: 'absolute', left: 32, right: 32, top: insets.top + 70, alignItems: 'center' }}>
          <View style={{ backgroundColor: 'rgba(15,16,18,.75)', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 }}>
            <T w="semibold" size={12} color="#fff" style={{ textAlign: 'center' }}>Sizes as they look with the phone at arm’s length, about 40 cm above the plate</T>
          </View>
        </View>
      )}

      <View style={{ position: 'absolute', top: insets.top + 10, left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <IconButton name="close" label="Close camera" onPress={() => closeModal()} />
        <View style={{ backgroundColor: C.lime, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20 }}>
          <T color={C.onLime} w="extrabold" size={12}>Snap & Count · {mealType}</T>
        </View>
        <IconButton name="info" label="Portion size guide" onPress={() => router.push('/portions')} />
      </View>

      {phase.kind === 'camera' && permission && !permission.granted && (
        <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 16 }}>
          <T w="extrabold" size={20} color="#fff" style={{ textAlign: 'center' }}>Allow the camera to snap your meals</T>
          <Button tone="lime" title="Allow camera" onPress={requestPermission} />
          <Button tone="white" title="Choose a photo instead" onPress={pick} />
        </View>
      )}

      {phase.kind === 'analyzing' && <ScanLine />}
      {phase.kind === 'analyzing' && (
        <View style={{ position: 'absolute', left: 16, right: 16, bottom: insets.bottom + 24, backgroundColor: 'rgba(15,16,18,.85)', borderRadius: 20, padding: 18, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <ActivityIndicator color={C.lime} />
          <View style={{ flex: 1 }}>
            <T w="extrabold" size={15} color="#fff">Reading your plate…</T>
            <SlowHint stage={phase.stage} />
          </View>
        </View>
      )}

      {phase.kind === 'error' && (
        <View style={{ position: 'absolute', left: 16, right: 16, bottom: insets.bottom + 24, backgroundColor: C.card, borderRadius: 24, padding: 18, gap: 12 }}>
          <T w="extrabold" size={16}>Couldn’t count this one</T>
          <T size={13} color={C.muted}>{phase.message}</T>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Button title="Try again" onPress={() => setPhase({ kind: 'camera' })} style={{ flex: 1 }} />
            <Button tone="lime" title="Add manually" onPress={() => router.replace({ pathname: '/add-food', params: { mealType, ...(params.date ? { date: params.date } : {}) } })} />
          </View>
        </View>
      )}

      {phase.kind === 'camera' && permission?.granted && (
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: insets.bottom + 28, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-evenly' }}>
          <IconButton name="records" label="Choose a photo from the gallery" onPress={pick} />
          <Pressable accessibilityRole="button" accessibilityLabel="Take photo" onPress={capture}
            style={({ pressed }) => ({ width: 78, height: 78, borderRadius: 39, borderWidth: 4, borderColor: '#fff', alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}>
            <View style={{ width: 62, height: 62, borderRadius: 31, backgroundColor: C.lime }} />
          </Pressable>
          <IconButton name="target" label={sizeGuide ? 'Hide portion size rings' : 'Show portion size rings'} tone={sizeGuide ? 'lime' : undefined} onPress={() => setSizeGuide((v) => !v)} />
        </View>
      )}
    </View>
  );
}

function Result({ uri, analysis, mealType, setMealType, date = todayKey(), onRetake }: { date?: string; uri: string; analysis: MealAnalysis; mealType: MealType; setMealType: (m: MealType) => void; onRetake: () => void }) {
  const insets = useSafeAreaInsets();
  const { width: screenW } = useWindowDimensions();
  const { dispatch } = useStore();
  const [items, setItems] = useState<ResultItem[]>(() =>
    analysis.items.map((i, boxIdx) => ({
      name: i.name, grams: i.portionGrams, kcal: i.kcal, proteinG: i.proteinG, carbsG: i.carbsG, fatG: i.fatG, fiberG: i.fiberG,
      confidence: i.confidence, label: i.portionLabel, alternatives: i.alternatives, options: i.options, per100g: i.per100g, boxIdx,
      pieceGrams: i.pieceGrams, unit: i.unit,
    })),
  );
  const totals = useMemo(() => sumItems(items), [items]);

  const imgW = Math.min(screenW, 520);
  const scale = imgW / analysis.image.width;
  const imgH = analysis.image.height * scale;

  // Countable dishes (roti, idli...) step one piece at a time; the rest by 15 %.
  const adjust = (idx: number, dir: 1 | -1) =>
    setItems((xs) => xs.map((x, i) => {
      if (i !== idx) return x;
      if (x.pieceGrams && x.unit) {
        const n = Math.max(1, Math.round(x.grams / x.pieceGrams) + dir);
        return { ...x, ...scaleItem(x, n * x.pieceGrams), label: `${n} ${x.unit}` };
      }
      return { ...x, ...scaleItem(x, Math.max(5, Math.round(x.grams * (dir > 0 ? 1.15 : 0.85)))) };
    }));
  const setPortion = (idx: number, grams: number, label: string) =>
    setItems((xs) => xs.map((x, i) => (i !== idx ? x : { ...x, ...scaleItem(x, grams), label })));
  const removeItem = (idx: number) => setItems((xs) => xs.filter((_, i) => i !== idx));
  // Replace a wrong guess with one of the next-closest dishes; the old one becomes a swap option.
  const swap = (idx: number, opt: DishOption) =>
    setItems((xs) => xs.map((x, i) => i !== idx ? x : {
      ...x, ...fromPer100g(opt.per100g, opt.portionGrams), name: opt.name, label: opt.portionLabel, per100g: opt.per100g,
      pieceGrams: opt.pieceGrams, unit: opt.unit, confidence: 1, alternatives: [],
      options: [
        { name: x.name, code: '', per100g: x.per100g, portionGrams: x.grams, portionLabel: x.label, pieceGrams: x.pieceGrams, unit: x.unit },
        ...x.options.filter((o) => o.name !== opt.name),
      ],
    }));

  const log = () => {
    const id = newId();
    dispatch({
      type: 'addMeal',
      meal: {
        id, date, at: loggedAt(date, mealType), mealType, source: 'snap', photoUri: keepPhoto(uri, id),
        items: items.map(({ name, grams, kcal, proteinG, carbsG, fatG, fiberG }) => ({ name, grams, kcal, proteinG, carbsG, fatG, fiberG })),
      },
    });
    closeModal();
  };

  const [pastPhoto, setPastPhoto] = useState(false);
  const MACROS = [
    { l: 'Carbs', v: totals.carbsG, c: C.carbs },
    { l: 'Protein', v: totals.proteinG, c: C.protein },
    { l: 'Fat', v: totals.fatG, c: C.fat },
  ];
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      {/* Light clock over the photo; dark once the light sheet slides under it. */}
      <StatusBar style={pastPhoto ? 'dark' : 'light'} />
      <ScrollView scrollEventThrottle={32} onScroll={(e) => { const past = e.nativeEvent.contentOffset.y > Math.max(imgH, 260) - insets.top - 28; if (past !== pastPhoto) setPastPhoto(past); }}
        contentContainerStyle={{ paddingBottom: 110 + insets.bottom, alignSelf: 'center', width: '100%', maxWidth: 520 }}>
        <View style={{ width: imgW, height: Math.max(imgH, 260), backgroundColor: '#0B1F18', justifyContent: 'center' }}>
          <Image source={{ uri }} style={{ width: imgW, height: imgH }} contentFit="fill" accessibilityLabel="Your meal photo" />
          {items.map((x, i) => {
            const box = analysis.items[x.boxIdx].box;
            const top = (Math.max(imgH, 260) - imgH) / 2;
            const boxTop = top + box.y * scale, boxH = box.height * scale;
            // Keep the label clear of the clock and the buttons when a box reaches the top of the photo.
            const clear = insets.top + 62 - boxTop;
            const labelTop = clear > 8 && clear < boxH - 36 ? clear : 8;
            return (
              <View key={x.boxIdx} pointerEvents="none" style={{ position: 'absolute', left: box.x * scale, top: top + box.y * scale, width: box.width * scale, height: box.height * scale, borderWidth: 2, borderColor: 'rgba(255,255,255,0.75)', borderRadius: 18 }}>
                <View style={{ position: 'absolute', top: labelTop, left: 8, flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#FFFFFF', borderRadius: 14, paddingHorizontal: 9, paddingVertical: 5, maxWidth: Math.max(90, box.width * scale - 16) }}>
                  <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: i === 0 ? C.orange : C.inverse }} />
                  <T w="bold" size={11} color="#10231C" numberOfLines={1}>{x.name}{x.confidence < 1 ? ` · ${Math.round(x.confidence * 100)}%` : ''}</T>
                </View>
              </View>
            );
          })}
          <Svg pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: insets.top + 90 }}>
            <Defs>
              <LinearGradient id="scrim" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#000" stopOpacity={0.55} />
                <Stop offset="1" stopColor="#000" stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#scrim)" />
          </Svg>
          <View style={{ position: 'absolute', top: insets.top + 8, left: 16, right: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Pressable accessibilityRole="button" accessibilityLabel="Retake photo" onPress={onRetake} hitSlop={6}
              style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(0,0,0,0.38)', alignItems: 'center', justifyContent: 'center' }}>
              <Lu name="ChevronLeft" size={22} color="#FFFFFF" stroke={2.4} />
            </Pressable>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.lime, paddingHorizontal: 12, height: 34, borderRadius: 17 }}>
              <Lu name="ScanLine" size={15} color={C.onLime} stroke={2.5} />
              <T color={C.onLime} w="extrabold" size={12}>{items.length} {items.length === 1 ? 'item' : 'items'} found</T>
            </View>
          </View>
        </View>

        <View style={{ marginTop: -28, backgroundColor: C.bg, borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingHorizontal: 18, paddingTop: 12, gap: 14 }}>
        <View style={{ alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: C.line }} />
        <View>
          <Label>{mealType} total</Label>
          <T w="extrabold" size={44} style={{ letterSpacing: -2 }}>{fmt(totals.kcal)}<T w="bold" size={16} color={C.muted}> kcal</T></T>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {MACROS.map((m) => (
            <View key={m.l} style={{ flex: 1, borderRadius: 18, padding: 12, backgroundColor: `${m.c}1F`, gap: 2 }}>
              <T w="bold" size={12} color={m.c}>{m.l}</T>
              <T w="extrabold" size={21}>{Math.round(m.v)}<T w="bold" size={12} color={C.muted}> g</T></T>
            </View>
          ))}
        </View>

        <View style={{ flexDirection: 'row', gap: 6 }}>
          {MEAL_TYPES.map((m) => (
            <Pressable key={m} accessibilityRole="button" accessibilityState={{ selected: m === mealType }} onPress={() => setMealType(m)}
              style={{ flex: 1, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: m === mealType ? C.inverse : C.card }}>
              <T w="bold" size={12} color={m === mealType ? '#fff' : C.ink}>{m}</T>
            </Pressable>
          ))}
        </View>

        <Card style={{ paddingVertical: 4 }}>
          {items.map((x, i) => (
            <Row key={x.boxIdx} last={i === items.length - 1} style={{ paddingVertical: 8, alignItems: 'flex-start' }}>
              <FoodThumb name={x.name} size={44} radius={22} />
              <View style={{ flex: 1, gap: 2 }}>
                <T w="extrabold" size={14}>{x.name}</T>
                <T size={11} color={C.muted}>{x.label} · {Math.round(x.grams)} g · P {Math.round(x.proteinG)} C {Math.round(x.carbsG)} F {Math.round(x.fatG)}</T>
                {x.confidence < 0.7 && x.alternatives.length > 0 && <T size={11} color={C.warn}>Not sure. Could be {x.alternatives.join(', ')}</T>}
                {x.options.length > 0 && (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginTop: 4 }}>
                    <T size={11} color={C.muted}>Not this? </T>
                    {x.options.map((o) => (
                      <Pressable key={o.name} accessibilityRole="button" accessibilityLabel={`Change ${x.name} to ${o.name}`} onPress={() => swap(i, o)} hitSlop={4}
                        style={{ backgroundColor: C.bg, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 4 }}>
                        <T w="bold" size={11}>{o.name}</T>
                      </Pressable>
                    ))}
                  </View>
                )}
                {!x.pieceGrams && portionChoices(x.name).length > 0 && (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                    {portionChoices(x.name).map((pc) => {
                      const on = Math.abs(pc.grams - x.grams) < 3;
                      return (
                        <Pressable key={pc.label} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`${x.name}: ${pc.label}`}
                          onPress={() => setPortion(i, pc.grams, pc.label)} hitSlop={3}
                          style={{ borderRadius: 10, paddingHorizontal: 9, paddingVertical: 5, backgroundColor: on ? C.inverse : C.bg }}>
                          <T w="bold" size={11} color={on ? C.lime : C.ink}>{pc.label}</T>
                        </Pressable>
                      );
                    })}
                  </View>
                )}
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 }}>
                  <IconButton name="minus" label={`Less ${x.name}`} size={32} tone="white" onPress={() => adjust(i, -1)} />
                  <IconButton name="plus" label={`More ${x.name}`} size={32} tone="lime" onPress={() => adjust(i, 1)} />
                  <Pressable accessibilityRole="button" onPress={() => removeItem(i)} hitSlop={8}><T w="bold" size={12} color={C.muted}>Remove</T></Pressable>
                </View>
              </View>
              <T w="extrabold" size={15}>{fmt(x.kcal)}</T>
            </Row>
          ))}
        </Card>

        {analysis.hiddenCalorieNotes.length > 0 && (
          <Card tone="sky" style={{ flexDirection: 'row', gap: 10 }}>
            <Icon name="drop" size={18} color={C.skyInk} />
            <T size={12} color={C.skyInk} style={{ flex: 1, lineHeight: 18 }}>{analysis.hiddenCalorieNotes.join(' ')}</T>
          </Card>
        )}
        <T size={11} color={C.muted} style={{ textAlign: 'center' }}>
          Calories from the Indian Nutrient Databank. Portions start at a standard serving: adjust with − and +, or swap a dish that’s wrong.
        </T>
        <Pressable onPress={() => router.push('/portions')} accessibilityRole="link" style={{ alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 6, padding: 6 }}>
          <Icon name="info" size={14} color={C.muted} />
          <T w="bold" size={12} color={C.muted} style={{ textDecorationLine: 'underline' }}>How big is a katori?</T>
        </Pressable>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
          <Lu name="Lock" size={13} color={C.muted} />
          <T w="semibold" size={11} color={C.muted}>Counted on your phone, with no upload to count it.</T>
        </View>
        </View>
      </ScrollView>

      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 12, paddingBottom: insets.bottom + 12, alignItems: 'center', backgroundColor: C.bg, borderTopWidth: 1, borderTopColor: C.line }}>
        <Button style={{ width: '100%', maxWidth: 484 }} title={`Add to ${mealType.toLowerCase()} · ${fmt(totals.kcal)} kcal`} icon="arrow" onPress={log} disabled={items.length === 0} />
      </View>
    </View>
  );
}

/** After a while, explain the wait: the first photo also loads the food model. */
function SlowHint({ stage }: { stage: string }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => { const t = setTimeout(() => setSlow(true), 12000); return () => clearTimeout(t); }, []);
  return (
    <T size={12} color="#C9CDD2">
      {slow ? 'Still working. The first photo after opening the app takes a little longer.' : stage}
    </T>
  );
}

/** A lime line sweeping over the photo while it is being read. */
function ScanLine() {
  const y = useSharedValue(0);
  useEffect(() => { y.set(withRepeat(withTiming(1, { duration: 1600, easing: Easing.inOut(Easing.quad) }), -1, true)); }, [y]);
  const style = useAnimatedStyle(() => ({ top: `${10 + y.value * 60}%` }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 24, right: 24, height: 3, borderRadius: 2, backgroundColor: C.lime, shadowColor: C.lime, shadowOpacity: 0.9, shadowRadius: 12, elevation: 8 }, style]} />
  );
}

/** Copy the photo out of the cache (which Android may clear) into the app's own storage. */
function keepPhoto(uri: string, id: string) {
  try {
    const dir = new Directory(Paths.document, 'meal-photos');
    if (!dir.exists) dir.create();
    const dest = new File(dir, `${id}.jpg`);
    new File(uri).copySync(dest);
    return dest.uri;
  } catch {
    return undefined;
  }
}
