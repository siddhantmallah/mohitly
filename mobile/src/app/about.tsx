import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Backdrop } from '@/components/Art';
import { FoodThumb } from '@/components/FoodThumb';
import { Glyph, GlyphTile, type GlyphName } from '@/components/Glyphs';
import { Icon } from '@/components/Icon';
import { MadeBy } from '@/components/MadeBy';
import { Appear } from '@/components/Motion';
import { Card, IconButton, Label, T } from '@/components/ui';
import { PHOTO_CREDITS } from '@/data/foodPhotos';
import { MEDICAL_NOTE } from '@/data/privacy';
import { C } from '@/theme/tokens';

const PROMISES: [GlyphName, string, string][] = [
  ['shield', 'Private by design', 'No account, no server, no ads. Your diary, health data and photos stay on this phone.'],
  ['phone', 'Works offline', 'Snap & Count, the food list and every chart run on the phone itself.'],
  ['brain', 'Your data, read for you', 'Patterns and readiness come from your own logs and band, never from other people’s data.'],
];

const SOURCES: [string, string][] = [
  ['Indian Nutrient Databank (INDB)', 'Nutrition for about 1,000 cooked Indian dishes.'],
  ['USDA FoodData Central', 'Proteins, dairy, fruit, nuts and basics.'],
  ['Google SigLIP', 'The on-phone model that recognises dishes in a photo.'],
  ['Wikimedia Commons', 'Example dish photos, each under the free licence listed below.'],
];

export default function About() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [showCredits, setShowCredits] = useState(false);
  const credits = Object.entries(PHOTO_CREDITS);
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Backdrop variant="profile" width={width} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingTop: insets.top + 10, paddingBottom: insets.bottom + 24, gap: 12, maxWidth: 560, width: '100%', alignSelf: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <IconButton name="back" label="Back" onPress={() => router.back()} />
          <View style={{ flex: 1 }}><Label>Mohitly</Label><T w="extrabold" size={26}>About</T></View>
        </View>

        <Appear index={0}>
          <Card tone="ink" style={{ alignItems: 'center', gap: 8, paddingVertical: 24 }}>
            <View style={{ width: 72, height: 72, borderRadius: 24, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center' }}>
              <Glyph name="diary" size={40} color={C.onLime} active />
            </View>
            <T w="extrabold" size={24} color="#fff">Mohitly</T>
            <T w="semibold" size={12} color="#A9AEB6">Version {Constants.expoConfig?.version ?? '1.0.0'} · calorie, sleep and health tracker</T>
          </Card>
        </Appear>

        <Appear index={1}>
          <Card style={{ gap: 14 }}>
            {PROMISES.map(([g, t, b]) => (
              <View key={t} style={{ flexDirection: 'row', gap: 12 }}>
                <GlyphTile name={g} size={38} tint="#E5F5A6" ink="#4D5C0E" />
                <View style={{ flex: 1 }}>
                  <T w="extrabold" size={14}>{t}</T>
                  <T size={12} color={C.muted} style={{ lineHeight: 17 }}>{b}</T>
                </View>
              </View>
            ))}
          </Card>
        </Appear>

        <Appear index={2}>
          <Card style={{ gap: 10 }}>
            <Label>Data and models</Label>
            {SOURCES.map(([t, b]) => (
              <View key={t}>
                <T w="bold" size={13}>{t}</T>
                <T size={12} color={C.muted}>{b}</T>
              </View>
            ))}
            <T size={11} color={C.muted} style={{ lineHeight: 16 }}>{MEDICAL_NOTE}</T>
            <Pressable onPress={() => router.push('/privacy')} hitSlop={8} accessibilityRole="link"><T w="bold" size={13} style={{ textDecorationLine: 'underline' }}>Privacy policy</T></Pressable>
          </Card>
        </Appear>

        <Appear index={3}>
          <Card style={{ gap: 10 }}>
            <Pressable onPress={() => setShowCredits((v) => !v)} accessibilityRole="button" accessibilityState={{ expanded: showCredits }}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <T w="extrabold" size={14}>Photo credits</T>
                <T size={12} color={C.muted}>{credits.length} dish photos from Wikimedia Commons</T>
              </View>
              <Icon name={showCredits ? 'minus' : 'plus'} size={18} color={C.muted} />
            </Pressable>
            {showCredits && credits.map(([k, c]) => (
              <Pressable key={k} onPress={() => Linking.openURL(c.url)} accessibilityRole="link"
                style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4 }}>
                <FoodThumb name={k} size={36} radius={10} />
                <View style={{ flex: 1 }}>
                  <T w="bold" size={12} style={{ textTransform: 'capitalize' }}>{k}</T>
                  <T size={10} color={C.muted} numberOfLines={2}>{c.author} · {c.license}</T>
                </View>
                <Icon name="link" size={14} color={C.navIdle} />
              </Pressable>
            ))}
          </Card>
        </Appear>

        <MadeBy />
      </ScrollView>
    </View>
  );
}
