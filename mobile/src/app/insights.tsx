import { router } from 'expo-router';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Backdrop } from '@/components/Art';
import { Glyph, GlyphTile } from '@/components/Glyphs';
import { Appear } from '@/components/Motion';
import { Card, IconButton, Label, T } from '@/components/ui';
import { fmt } from '@/lib/nutrition';
import { findPatterns, type Pattern } from '@/lib/patterns';
import { hm } from '@/lib/sleep';
import { useStore } from '@/lib/store';
import { C } from '@/theme/tokens';

const TONE = { good: ['#E3F5EA', '#1F7A4D'], warn: ['#FDE7DC', '#B4470A'], tip: ['#E8ECFB', '#3E4C8A'] } as const;
const show = (v: number, unit: string) => (unit === 'kcal' ? `${fmt(Math.round(v))} kcal` : unit === 'min' ? hm(Math.round(v)) : `${Math.round(v)}`);

export default function Insights() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { state } = useStore();
  const { patterns, daysLogged, nights } = findPatterns(state);

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Backdrop variant="reports" width={width} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingTop: insets.top + 10, paddingBottom: insets.bottom + 24, gap: 12, maxWidth: 560, width: '100%', alignSelf: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <IconButton name="back" label="Back" onPress={() => router.back()} />
          <View style={{ flex: 1 }}><Label>From your own data</Label><T w="extrabold" size={26}>Your patterns</T></View>
        </View>

        <Appear index={0}>
          <Card tone="ink" style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 18 }}>
            <View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center' }}>
              <Glyph name="brain" size={28} color={C.onLime} />
            </View>
            <View style={{ flex: 1 }}>
              <T w="extrabold" size={16} color="#fff">{patterns.length ? `${patterns.length} pattern${patterns.length === 1 ? '' : 's'} found` : 'Still learning'}</T>
              <T size={12} color="#C9CDD2" style={{ lineHeight: 17 }}>Looked at {daysLogged} logged days and {nights} nights. Everything is worked out on this phone.</T>
            </View>
          </Card>
        </Appear>

        {patterns.length === 0 && (
          <Appear index={1}>
            <Card style={{ gap: 12 }}>
              <T w="extrabold" size={15}>Keep logging for a couple of weeks</T>
              <T size={12} color={C.muted} style={{ lineHeight: 17 }}>
                Patterns appear once there are enough days to compare, for example a few short nights and a few long ones. Log your meals and wear your band to bed.
              </T>
              {[['Days with meals logged', daysLogged, 14], ['Nights of sleep', nights, 10]].map(([l, v, goal]) => (
                <View key={l as string} style={{ gap: 4 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <T w="bold" size={12}>{l}</T>
                    <T w="bold" size={12} color={C.muted}>{Math.min(v as number, goal as number)} / {goal}</T>
                  </View>
                  <View style={{ height: 6, borderRadius: 3, backgroundColor: C.track, overflow: 'hidden' }}>
                    <View style={{ width: `${Math.min(100, ((v as number) / (goal as number)) * 100)}%`, height: 6, backgroundColor: C.limeEdge }} />
                  </View>
                </View>
              ))}
            </Card>
          </Appear>
        )}

        {patterns.map((p, i) => <PatternCard key={p.id} p={p} index={i + 1} />)}

        <T size={11} color={C.muted} style={{ lineHeight: 16, paddingHorizontal: 4 }}>
          These are links in your own data, not proof that one thing causes the other. They get more reliable the longer you log.
        </T>
      </ScrollView>
    </View>
  );
}

function PatternCard({ p, index }: { p: Pattern; index: number }) {
  const max = Math.max(...p.compare.map((c) => c.value), 1);
  return (
    <Appear index={index}>
      <Card style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <GlyphTile name={p.glyph} size={42} tint={TONE[p.tone][0]} ink={TONE[p.tone][1]} />
          <View style={{ flex: 1, gap: 4 }}>
            <T w="extrabold" size={15} style={{ lineHeight: 20 }}>{p.title}</T>
            <T size={12} color={C.muted} style={{ lineHeight: 17 }}>{p.body}</T>
          </View>
        </View>
        <View style={{ gap: 8 }}>
          {p.compare.map((c, k) => (
            <View key={c.label} style={{ gap: 4 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <T w="bold" size={11} color={C.muted}>{c.label}</T>
                <T w="extrabold" size={11}>{show(c.value, c.unit)}</T>
              </View>
              <View style={{ height: 10, borderRadius: 5, backgroundColor: C.track, overflow: 'hidden' }}>
                <View style={{ width: `${(c.value / max) * 100}%`, height: 10, borderRadius: 5, backgroundColor: k === 0 ? (p.tone === 'good' ? C.good : p.tone === 'warn' ? C.warn : '#6B7BD6') : C.navIdle }} />
              </View>
            </View>
          ))}
        </View>
        <T w="semibold" size={10} color={C.muted}>{p.evidence}</T>
      </Card>
    </Appear>
  );
}
