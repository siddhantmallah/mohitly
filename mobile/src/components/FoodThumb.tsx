import { Image } from 'expo-image';
import { View } from 'react-native';
import { FOOD_ALIASES, FOOD_PHOTOS } from '@/data/foodPhotos';
import { foodKind } from '@/lib/insights';
import { C, pair } from '@/theme/tokens';
import { Glyph } from './Glyphs';

/** The bundled photo key for a food name, if there is one. */
export function photoKey(name: string): string | undefined {
  const n = name.toLowerCase().trim();
  if (FOOD_PHOTOS[n]) return n;
  return FOOD_ALIASES.find(([re]) => re.test(n))?.[1];
}

/** A food's picture: the user's own snap if given, else a real photo of the dish, else an icon. */
export function FoodThumb({ name, uri, size = 46, radius }: { name: string; uri?: string; size?: number; radius?: number }) {
  const r = radius ?? size * 0.3;
  const key = uri ? undefined : photoKey(name);
  if (uri || key) {
    return (
      <View style={{ width: size, height: size, borderRadius: r, overflow: 'hidden', backgroundColor: C.track }}>
        <Image source={uri ? { uri } : FOOD_PHOTOS[key!]} style={{ width: size, height: size }} contentFit="cover" transition={150} accessibilityIgnoresInvertColors />
      </View>
    );
  }
  const k = foodKind(name);
  const c = pair(k.tint, k.ink);
  return (
    <View style={{ width: size, height: size, borderRadius: r, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center' }}>
      <Glyph name={k.glyph} size={size * 0.52} color={c.fg} />
    </View>
  );
}
