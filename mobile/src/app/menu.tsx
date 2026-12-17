import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { extractTextFromImage, isSupported } from 'expo-text-extractor';
import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, TextInput, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Backdrop } from '@/components/Art';
import { FoodThumb } from '@/components/FoodThumb';
import { Glyph } from '@/components/Glyphs';
import { Icon } from '@/components/Icon';
import { Appear, PressScale, tap, tick } from '@/components/Motion';
import { Button, Card, IconButton, Label, T } from '@/components/ui';
import { bankDay } from '@/lib/bank';
import { menuLines, rankMenu, RESTAURANT_FACTOR, type MenuPick } from '@/lib/menu';
import { computeTargets, extraBurn, fmt, mealTypeForNow, sumMeals, todayKey } from '@/lib/nutrition';
import { newId, useStore } from '@/lib/store';
import type { MealType } from '@/lib/types';
import { C, F } from '@/theme/tokens';

const VERDICT = {
  great: { label: 'Best picks', tint: '#E3F5EA', ink: '#1F7A4D' },
  ok: { label: 'Fine today', tint: '#FFF1C7', ink: '#8A6200' },
  heavy: { label: 'Heavy for today', tint: '#FDE7DC', ink: '#B4470A' },
} as const;

export default function Menu() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { state } = useStore();
  const [lines, setLines] = useState<string[] | null>(null);
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const key = todayKey();
  const eaten = sumMeals(state.meals.filter((m) => m.date === key));
  const t = computeTargets(state.profile);
  const left = { kcal: Math.max(0, bankDay(state).target + extraBurn(state.profile, state.health[key]?.activeKcal) - eaten.kcal), proteinG: Math.max(0, t.proteinG - eaten.proteinG) };
  const result = lines ? rankMenu(lines, left) : null;

  const read = async (camera: boolean) => {
    setError(null);
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1 };
    if (camera) {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) { setError('Allow the camera to photograph a menu, or choose a photo instead.'); return; }
    }
    const res = camera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    if (res.canceled || !res.assets[0]) return;
    setBusy(true);
    try {
      const text = await extractTextFromImage(res.assets[0].uri);
      const ls = menuLines(text);
      if (!ls.length) setError('No dish names found in that photo. Try a closer, straighter photo of one page.');
      setLines(ls);
      tap();
    } catch (e) {
      setError(e instanceof Error ? `Could not read the menu: ${e.message}` : 'Could not read the menu.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Backdrop variant="diary" width={width} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 18, paddingTop: insets.top + 10, paddingBottom: insets.bottom + 24, gap: 12, maxWidth: 560, width: '100%', alignSelf: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <IconButton name="back" label="Back" onPress={() => router.back()} />
          <View style={{ flex: 1 }}><Label>Eating out</Label><T w="extrabold" size={26}>Menu helper</T></View>
        </View>

        <Appear index={0}>
          <Card tone="ink" style={{ gap: 14, padding: 18 }}>
            <View style={{ flexDirection: 'row', gap: 14 }}>
              {[['Left today', `${fmt(left.kcal)} kcal`], ['Protein to go', `${Math.round(left.proteinG)} g`]].map(([l, v]) => (
                <View key={l} style={{ flex: 1 }}>
                  <T w="semibold" size={11} color="#A9AEB6">{l}</T>
                  <T w="extrabold" size={22} color="#fff">{v}</T>
                </View>
              ))}
            </View>
            {isSupported ? (
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Button title="Photograph menu" icon="camera" tone="lime" style={{ flex: 1 }} onPress={() => read(true)} disabled={busy} />
                <IconButton name="image" label="Choose a menu photo" size={52} tone="soft" onPress={() => read(false)} />
              </View>
            ) : (
              <T size={12} color="#C9CDD2">Reading menu photos works in the phone app. Here, type the dishes below.</T>
            )}
            <T size={11} color="#A9AEB6" style={{ lineHeight: 16 }}>The menu is read on your phone; nothing is uploaded.</T>
          </Card>
        </Appear>

        {busy && (
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <ActivityIndicator color={C.limeEdge} />
            <T w="bold" size={13}>Reading the menu…</T>
          </Card>
        )}
        {error && <Card style={{ borderWidth: 1.5, borderColor: C.warn }}><T size={13}>{error}</T></Card>}

        <Card style={{ gap: 10 }}>
          <T w="extrabold" size={14}>Or type the dishes</T>
          <TextInput value={typed} onChangeText={setTyped} multiline placeholder={'Paneer tikka\nDal makhani\nButter naan\nMasala dosa'} placeholderTextColor="#8A9099"
            accessibilityLabel="Dishes, one per line"
            style={{ minHeight: 96, backgroundColor: C.bg, borderRadius: 14, padding: 12, fontFamily: F.semibold, fontSize: 14, color: C.ink, textAlignVertical: 'top' }} />
          <Button title="Rank these dishes" tone="ink" disabled={!typed.trim()} onPress={() => { tick(); setError(null); setLines(menuLines([typed])); }} />
        </Card>

        {result && (
          <>
            {(['great', 'ok', 'heavy'] as const).map((v) => {
              const list = result.picks.filter((p) => p.verdict === v);
              if (!list.length) return null;
              return (
                <View key={v} style={{ gap: 8 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }}>
                    <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: VERDICT[v].ink }} />
                    <T w="extrabold" size={16}>{VERDICT[v].label}</T>
                    <T w="semibold" size={12} color={C.muted}>{list.length}</T>
                  </View>
                  {list.map((p, i) => <PickRow key={p.food.name} p={p} index={i} />)}
                </View>
              );
            })}
            {result.picks.length === 0 && (
              <Card style={{ alignItems: 'center', gap: 8, paddingVertical: 20 }}>
                <Glyph name="lens" size={34} color={C.muted} />
                <T w="bold" size={14}>No dishes recognised</T>
                <T size={12} color={C.muted} style={{ textAlign: 'center' }}>Try typing the dish names, one per line.</T>
              </Card>
            )}
            {result.unmatched.length > 0 && (
              <T size={11} color={C.muted} style={{ paddingHorizontal: 4, lineHeight: 16 }}>
                Not recognised: {result.unmatched.slice(0, 12).join(', ')}{result.unmatched.length > 12 ? ` and ${result.unmatched.length - 12} more` : ''}.
              </T>
            )}
            <T size={11} color={C.muted} style={{ paddingHorizontal: 4, lineHeight: 16 }}>
              Plated dishes are counted {Math.round((RESTAURANT_FACTOR - 1) * 100)}% bigger than home servings, since restaurants serve more and use more oil. Breads and sweets are counted by the piece.
            </T>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function PickRow({ p, index }: { p: MenuPick; index: number }) {
  const { dispatch } = useStore();
  const [logged, setLogged] = useState(false);
  const v = VERDICT[p.verdict];
  return (
    <Appear index={index}>
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 }}>
        <FoodThumb name={p.food.name} size={48} radius={14} />
        <View style={{ flex: 1, gap: 2 }}>
          <T w="extrabold" size={14} numberOfLines={1}>{p.line}</T>
          {p.line.toLowerCase() !== p.food.name.toLowerCase() && <T size={10} color={C.muted} numberOfLines={1}>counted as {p.food.name}</T>}
          <T w="bold" size={12}>{fmt(p.item.kcal)} kcal · P {Math.round(p.item.proteinG)} g</T>
          <View style={{ alignSelf: 'flex-start', backgroundColor: v.tint, borderRadius: 8, paddingHorizontal: 7, paddingVertical: 2, marginTop: 2 }}>
            <T w="bold" size={10} color={v.ink}>{p.why}</T>
          </View>
        </View>
        <PressScale accessibilityRole="button" accessibilityLabel={logged ? `${p.food.name} logged` : `Log ${p.food.name}`} disabled={logged}
          onPress={() => {
            tap(); setLogged(true);
            dispatch({ type: 'addMeal', meal: { id: newId(), date: todayKey(), at: new Date().toISOString(), mealType: mealTypeForNow() as MealType, source: 'manual', items: [p.item] } });
          }}
          style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: logged ? C.good : C.inverse }}>
          <Icon name={logged ? 'check' : 'plus'} size={18} color={logged ? '#fff' : C.lime} />
        </PressScale>
      </Card>
    </Appear>
  );
}
