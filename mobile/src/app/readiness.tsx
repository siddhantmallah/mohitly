import { router } from 'expo-router';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Backdrop } from '@/components/Art';
import { CountUp } from '@/components/CountUp';
import { GlyphTile } from '@/components/Glyphs';
import { Icon } from '@/components/Icon';
import { Appear } from '@/components/Motion';
import { Ring } from '@/components/Ring';
import { Card, IconButton, Label, T } from '@/components/ui';
import { readiness, VERDICT_COLOR } from '@/lib/readiness';
import { useStore } from '@/lib/store';
import { C } from '@/theme/tokens';

const TONE = { good: ['#E3F5EA', '#1F7A4D'], ok: ['#FFF1C7', '#8A6200'], bad: ['#FDE7DC', '#B4470A'] } as const;

export default function ReadinessScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { state } = useStore();
  const r = readiness(state);

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Backdrop variant="sleep" width={width} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingTop: insets.top + 10, paddingBottom: insets.bottom + 24, gap: 12, maxWidth: 560, width: '100%', alignSelf: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <IconButton name="back" label="Back" onPress={() => router.back()} />
          <View style={{ flex: 1 }}><Label>This morning</Label><T w="extrabold" size={26}>Readiness</T></View>
        </View>

        {!r ? (
          <Card tone="ink" style={{ gap: 10, padding: 20 }}>
            <T w="extrabold" size={20} color="#fff">{Object.keys(state.sleep).length ? 'Waiting for last night' : 'Not enough data yet'}</T>
            <T size={13} color="#C9CDD2" style={{ lineHeight: 19 }}>
              {Object.keys(state.sleep).length
                ? 'Your band has not sent last night’s sleep to the phone yet. Open your band’s app (Zepp, Huawei Health or Fitbit) so it syncs, then tap the refresh button at the top of Today. You can also log the night yourself on the Sleep screen.'
                : 'Readiness needs last night’s sleep or this morning’s resting heart rate. Wear your band to bed and sync it, or log your sleep on the Sleep screen.'}
            </T>
          </Card>
        ) : (
          <>
            <Appear index={0}>
              <Card tone="ink" style={{ padding: 20, gap: 16 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
                  <Ring size={130} stroke={13} progress={r.score / 100} color={VERDICT_COLOR[r.verdict]} track="rgba(255,255,255,0.09)">
                    <CountUp w="extrabold" size={38} color="#fff" value={r.score} />
                    <T w="bold" size={11} color="#A9AEB6">of 100</T>
                  </Ring>
                  <View style={{ flex: 1, gap: 6 }}>
                    <View style={{ alignSelf: 'flex-start', backgroundColor: VERDICT_COLOR[r.verdict], borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4 }}>
                      <T w="extrabold" size={12} color={C.onLime}>{r.title}</T>
                    </View>
                    <T size={13} color="#E3E5E8" style={{ lineHeight: 19 }}>{r.advice}</T>
                  </View>
                </View>
                {r.bedtime && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 14, padding: 12 }}>
                    <Icon name="moon" size={18} color="#C9D2FF" />
                    <T size={12} color="#E3E5E8" style={{ flex: 1 }}>For 8 hours before your usual wake-up, be in bed by <T w="extrabold" size={12} color="#fff">{r.bedtime}</T>.</T>
                  </View>
                )}
              </Card>
            </Appear>

            <Appear index={1}><T w="extrabold" size={17} style={{ marginTop: 4 }}>What went into it</T></Appear>
            {r.factors.map((f, i) => (
              <Appear key={f.title} index={2 + i}>
                <Card style={{ gap: 10 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <GlyphTile name={f.glyph} size={40} tint={TONE[f.tone][0]} ink={TONE[f.tone][1]} />
                    <View style={{ flex: 1 }}>
                      <T w="extrabold" size={14}>{f.title}</T>
                      <T size={12} color={C.muted} style={{ lineHeight: 17 }}>{f.detail}</T>
                    </View>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <View style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: C.track, overflow: 'hidden' }}>
                      <View style={{ width: `${Math.round(f.value * 100)}%`, height: 6, borderRadius: 3, backgroundColor: f.tone === 'good' ? C.good : f.tone === 'ok' ? '#E8B100' : C.warn }} />
                    </View>
                    <T w="bold" size={10} color={C.muted} style={{ width: 70, textAlign: 'right' }}>{f.weight}% of score</T>
                  </View>
                </Card>
              </Appear>
            ))}
          </>
        )}

        <Card style={{ gap: 6 }}>
          <T w="extrabold" size={14}>How readiness works</T>
          <T size={12} color={C.muted} style={{ lineHeight: 17 }}>
            It compares this morning with your own last two weeks, not with other people: last night’s sleep score, your resting heart rate against your usual, sleep owed this week, and how hard yesterday was. A resting heart rate well above your normal caps the day, however well you slept.
          </T>
          <T size={11} color={C.muted}>A guide, not medical advice. If you feel unwell, rest.</T>
        </Card>
      </ScrollView>
    </View>
  );
}
