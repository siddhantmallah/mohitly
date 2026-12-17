// Weekly check-in: what you ate against what the scale did, and the calorie plan that follows.
import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { tap } from '@/components/Motion';
import { Bar, Button, Card, IconButton, Label, T } from '@/components/ui';
import { checkin, NEED } from '@/lib/checkin';
import { useNow } from '@/lib/healthLabels';
import { computeTargets, fmt } from '@/lib/nutrition';
import { useStore } from '@/lib/store';
import { C } from '@/theme/tokens';

const signed = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toFixed(2)} kg`;

export default function CheckinScreen() {
  const insets = useSafeAreaInsets();
  const { state, dispatch } = useStore();
  const now = useNow();
  const p = state.profile;
  const c = checkin(state, new Date(now));
  const r = c.result;
  const current = computeTargets(p).kcal;
  const next = r?.learned != null ? computeTargets({ ...p, learnedKcal: r.learned }).kcal : current;
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const answer = (learnedKcal?: number) => { tap(); dispatch({ type: 'checkin', at: new Date().toISOString(), learnedKcal }); back(); };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingTop: insets.top + 10, paddingBottom: insets.bottom + 24, gap: 12, maxWidth: 560, width: '100%', alignSelf: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <IconButton name="back" label="Back" onPress={back} />
          <View style={{ flex: 1 }}><Label>Last 4 weeks</Label><T w="extrabold" size={26}>Weekly check-in</T></View>
        </View>

        {!p.isSet ? (
          <Card style={{ gap: 12, padding: 18 }}>
            <T w="extrabold" size={16}>Set up your body and goal first</T>
            <Button title="Open profile" onPress={() => router.push('/profile')} />
          </Card>
        ) : !r ? (
          <Card style={{ gap: 16, padding: 18 }}>
            <View style={{ gap: 6 }}>
              <T w="extrabold" size={18}>Learning how your body works</T>
              <T size={13} color={C.muted} style={{ lineHeight: 20 }}>
                Calorie formulas are an average of many people. With a few weigh-ins and logged days, Mohitly can work out what you really use and correct your plan.
              </T>
            </View>
            {([['Weigh-ins', c.weighIns, NEED.weighIns], ['Days between first and last', c.spanDays, NEED.spanDays], ['Full days logged in between', c.loggedDays, NEED.loggedDays]] as const).map(([l, v, m]) => (
              <View key={l} style={{ gap: 6 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <T w="bold" size={13}>{l}</T>
                  <T w="semibold" size={13} color={C.muted}>{Math.min(v, m)} of {m}</T>
                </View>
                <Bar value={v} max={m} height={6} color={C.limeEdge} />
              </View>
            ))}
            <Button title="Add today’s weight" onPress={() => router.push({ pathname: '/add-record', params: { kind: 'weight' } })} />
          </Card>
        ) : (
          <>
            <Card style={{ gap: 14, padding: 18 }}>
              {([
                ['You ate, on average', `${fmt(r.avgKcal)} kcal a day`, `${c.loggedDays} full days`],
                ['Your weight trend', `${signed(r.kgPerWeek)} a week`, `${r.trendFrom.toFixed(1)} to ${r.trendTo.toFixed(1)} kg, ${c.weighIns} weigh-ins`],
                ...(r.missingMeals ? [] : [['So you use about', `${fmt(r.realMaintenance)} kcal a day`, `Your plan assumed ${fmt(r.planMaintenance)}`]]),
              ] as [string, string, string][]).map(([l, v, n], i) => (
                <View key={l} style={{ gap: 2, borderTopWidth: i ? 1 : 0, borderTopColor: C.line, paddingTop: i ? 14 : 0 }}>
                  <T w="semibold" size={12} color={C.muted}>{l}</T>
                  <T w="extrabold" size={20}>{v}</T>
                  <T size={12} color={C.muted}>{n}</T>
                </View>
              ))}
            </Card>

            {r.missingMeals ? (
              <Card style={{ gap: 6, padding: 18 }}>
                <T w="extrabold" size={16}>Some meals look missing</T>
                <T size={13} color={C.muted} style={{ lineHeight: 20 }}>What is logged is too little to explain your weight, so your plan stays as it is. Snacks, chai, oil and weekend meals are the usual gaps.</T>
              </Card>
            ) : r.learned == null ? (
              <Card style={{ gap: 6, padding: 18 }}>
                <T w="extrabold" size={16}>Your plan fits</T>
                <T size={13} color={C.muted} style={{ lineHeight: 20 }}>Your own numbers agree with {fmt(current)} kcal a day. Nothing to change this week.</T>
              </Card>
            ) : (
              <View style={{ backgroundColor: C.lime, borderRadius: 24, padding: 18, gap: 14 }}>
                <View style={{ gap: 4 }}>
                  <T w="bold" size={13} color={C.onLime}>Suggested goal</T>
                  <T w="extrabold" size={34} color={C.onLime}>{fmt(next)} <T w="bold" size={14} color={C.onLime}>kcal a day</T></T>
                  <T w="semibold" size={13} color={C.onLime}>
                    Now {fmt(current)}. {next > current ? 'You can eat a little more and still reach your target.' : next < current ? 'A little less keeps you on the pace you chose.' : 'Already at the lowest level Mohitly suggests, so it stays.'}
                  </T>
                </View>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <Button title="Use it" style={{ flex: 1 }} onPress={() => answer(r.learned!)} />
                  <Button title="Keep mine" tone="white" style={{ flex: 1 }} onPress={() => answer()} />
                </View>
              </View>
            )}
          </>
        )}
        {p.learnedKcal ? <Button title="Go back to the standard formula" tone="white" onPress={() => answer(0)} /> : null}
        <T size={11} color={C.muted} style={{ lineHeight: 16 }}>An estimate from your own log, using about 7,700 kcal per kg. Not medical advice.</T>
      </ScrollView>
    </View>
  );
}
