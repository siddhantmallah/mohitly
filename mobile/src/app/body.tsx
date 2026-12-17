// The body report (lib/assess.ts): what matters most first, then every measure with its cut-off.
import { router, type Href } from 'expo-router';
import { Linking, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Glyph } from '@/components/Glyphs';
import { Icon } from '@/components/Icon';
import { Appear, Fill, PressScale } from '@/components/Motion';
import { Button, Card, IconButton, StatusShield, T } from '@/components/ui';
import { assess, type Finding, type Status } from '@/lib/assess';
import { useNow } from '@/lib/healthLabels';
import { closeModal } from '@/lib/nav';
import { fmt } from '@/lib/nutrition';
import { useStore } from '@/lib/store';
import { C, isDark } from '@/theme/tokens';

const GROUPS = ['Body', 'Heart and sugar', 'Food', 'Movement and sleep'] as const;
const tone = (s: Status) => (s === 'good' ? C.good : s === 'act' ? C.warn : isDark() ? '#E8B64A' : '#8A6200');
const SOURCES: [string, string][] = [
  ['BMI for Asian adults, WHO', 'https://pubmed.ncbi.nlm.nih.gov/14726171/'],
  ['Waist under half your height, NICE', 'https://www.nice.org.uk/guidance/ng246'],
  ['Indian Diabetes Risk Score', 'https://pubmed.ncbi.nlm.nih.gov/16334618/'],
  ['Free sugars, WHO', 'https://www.who.int/publications/i/item/9789241549028'],
  ['Physical activity, WHO', 'https://www.who.int/publications/i/item/9789240015128'],
];

export default function Body() {
  const insets = useSafeAreaInsets();
  const now = useNow();
  const { state } = useStore();
  const p = state.profile;
  if (!p.isSet) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, paddingHorizontal: 18, paddingTop: insets.top + 10, gap: 16 }}>
        <IconButton name="back" label="Back" onPress={() => closeModal()} />
        <Card style={{ padding: 20, gap: 14 }}>
          <T w="extrabold" size={20}>Your body report starts with you</T>
          <T size={14} color={C.muted} style={{ lineHeight: 20 }}>Answer a few questions and Mohitly works out your energy needs, risks and the first thing worth changing.</T>
          <Button title="Set up my profile" icon="arrow" onPress={() => router.push('/setup' as Href)} />
        </Card>
      </View>
    );
  }
  const a = assess(state, new Date(now));
  const good = a.findings.filter((f) => f.status === 'good').length;
  const e = a.energy;
  const top = Math.max(e.maintenance, e.plan);

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingTop: insets.top + 10, paddingBottom: insets.bottom + 28, gap: 14, maxWidth: 560, width: '100%', alignSelf: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <IconButton name="back" label="Back" onPress={() => closeModal()} />
          <T w="extrabold" size={26} style={{ flex: 1 }}>Body report</T>
        </View>

        {a.urgent && (
          <Card style={{ gap: 8, padding: 18, borderWidth: 2, borderColor: C.warn }}>
            <T w="extrabold" size={16} color={C.warn}>Please check this now</T>
            <T w="semibold" size={14} style={{ lineHeight: 21 }}>{a.urgent}</T>
            <Pressable accessibilityRole="button" onPress={() => Linking.openURL('tel:112')} hitSlop={8}><T w="extrabold" size={14} color={C.warn}>Call 112 (emergency, India)</T></Pressable>
          </Card>
        )}

        <Appear index={0}>
          <Card style={{ padding: 18, gap: 16 }}>
            <View style={{ gap: 4 }}>
              <T w="extrabold" size={20}>{a.priorities.length ? 'What to change first' : 'Nothing stands out'}</T>
              <T size={13} color={C.muted} style={{ lineHeight: 19 }}>{good} of {a.findings.length} measures look good.{a.basis.length ? ` Based on ${a.basis.join(', ')}.` : ' Log a few days to fill in the rest.'}</T>
            </View>
            {a.priorities.map((f, i) => (
              <View key={f.id} style={{ flexDirection: 'row', gap: 14 }}>
                <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center' }}><T w="extrabold" size={14} color={C.onLime}>{i + 1}</T></View>
                <View style={{ flex: 1, gap: 3 }}>
                  <T w="extrabold" size={15}>{f.title}: <T w="extrabold" size={15} color={tone(f.status)}>{f.value}</T></T>
                  <T size={13} color={C.muted} style={{ lineHeight: 19 }}>{f.text}</T>
                </View>
              </View>
            ))}
          </Card>
        </Appear>

        <Appear index={1}>
          <Card style={{ padding: 18, gap: 14 }}>
            <T w="extrabold" size={17}>Your energy</T>
            {([['At rest', e.bmr, C.navIdle], ['With your day and workouts', e.maintenance, C.ink], ['Your plan', e.plan, C.limeEdge]] as const).map(([l, v, c], i) => (
              <View key={l} style={{ gap: 6 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T w="bold" size={13}>{l}</T><T w="extrabold" size={13}>{fmt(v)} kcal</T></View>
                <Fill pct={v / top} color={c} track={C.track} height={8} delay={250 + i * 120} />
              </View>
            ))}
            <T size={12} color={C.muted} style={{ lineHeight: 18 }}>
              {e.method}. {e.learned ? 'Corrected by your own weigh-ins, which is the most accurate way.' : 'Formulas can be 200 kcal off for one person. Weigh in weekly and the check-in corrects it.'}
            </T>
            <PressScale accessibilityRole="button" onPress={() => router.push('/checkin')} style={{ alignSelf: 'flex-start' }}><T w="extrabold" size={13}>Open weekly check-in</T></PressScale>
          </Card>
        </Appear>

        {GROUPS.map((g, i) => {
          const list = a.findings.filter((f) => f.group === g);
          return list.length ? <Appear key={g} index={i + 2}><Group title={g} list={list} /></Appear> : null;
        })}

        {a.missing.length > 0 && (
          <Card style={{ padding: 18, gap: 4 }}>
            <T w="extrabold" size={17}>Add these for a better report</T>
            {a.missing.map((m, i) => (
              <PressScale key={m.title} accessibilityRole="button" onPress={() => router.push(m.href as Href)}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderTopColor: C.line }}>
                <View style={{ flex: 1 }}>
                  <T w="bold" size={14}>{m.title}</T>
                  <T size={12} color={C.muted} style={{ lineHeight: 17 }}>{m.why}</T>
                </View>
                <Icon name="plus" size={16} color={C.ink} />
              </PressScale>
            ))}
          </Card>
        )}

        <View style={{ gap: 8, paddingHorizontal: 4 }}>
          <T size={12} color={C.muted} style={{ lineHeight: 18 }}>A screening guide for adults that uses your own averages. It is not a diagnosis: show a doctor anything marked high, and do not change medicine because of it.</T>
          <T w="bold" size={12}>Where the limits come from</T>
          {SOURCES.map(([t, u]) => <Pressable key={u} accessibilityRole="link" hitSlop={6} onPress={() => Linking.openURL(u)}><T size={12} color={C.muted} style={{ textDecorationLine: 'underline' }}>{t}</T></Pressable>)}
        </View>
      </ScrollView>
      <StatusShield />
    </View>
  );
}

function Group({ title, list }: { title: string; list: Finding[] }) {
  return (
    <Card style={{ padding: 18, gap: 4 }}>
      <T w="extrabold" size={17}>{title}</T>
      {list.map((f, i) => (
        <View key={f.id} style={{ flexDirection: 'row', gap: 12, paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderTopColor: C.line }}>
          <Glyph name={f.glyph} size={24} color={C.ink} />
          <View style={{ flex: 1, gap: 3 }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
              <T w="bold" size={14} style={{ flexShrink: 1 }}>{f.title}</T>
              <T w="extrabold" size={14}>{f.value}</T>
            </View>
            <T w="bold" size={12} color={tone(f.status)}>{f.word}</T>
            <T size={13} color={C.muted} style={{ lineHeight: 19 }}>{f.text}</T>
          </View>
        </View>
      ))}
    </Card>
  );
}
