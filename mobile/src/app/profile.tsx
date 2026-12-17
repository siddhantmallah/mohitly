import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { Image, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAdChoices } from '@/components/AdSlot';
import { Icon, type IconName } from '@/components/Icon';
import { Segmented } from '@/components/Field';
import { MadeBy } from '@/components/MadeBy';
import { Appear, PressScale, tick } from '@/components/Motion';
import { ActivityFields, BasicsFields, BmiCard, BodyFields, FoodFields, GoalFields, HealthFields, PlanCard, RoutineFields, ShapeFields } from '@/components/ProfileFields';
import { ProTag } from '@/components/ProGate';
import { Button, Card, IconButton, T, StatusShield, Toggle } from '@/components/ui';
import { SELLS_PRO, SIGN_IN } from '@/config';
import { useCloudStatus } from '@/lib/cloud';
import { timeAgo } from '@/lib/healthLabels';
import { closeModal } from '@/lib/nav';
import { locked } from '@/lib/pro';
import { useStore } from '@/lib/store';
import { useProfileDraft } from '@/lib/useProfileDraft';
import { C } from '@/theme/tokens';

export default function Profile() {
  const insets = useSafeAreaInsets();
  const { section } = useLocalSearchParams<{ section?: string }>();
  const { state, dispatch } = useStore();
  const f = useProfileDraft();
  const [saved, setSaved] = useState(false);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  // A link such as /profile?section=activity opens at that part.
  const [spot, setSpot] = useState<number | null>(null);
  const at = (id: string) => (e: { nativeEvent: { layout: { y: number } } }) => { if (id === section && spot == null) setSpot(e.nativeEvent.layout.y); };
  useEffect(() => {
    if (spot == null) return;
    const t = setTimeout(() => scroll.current?.scrollTo({ y: spot - insets.top - 12, animated: true }), 350);
    return () => clearTimeout(t);
  }, [spot, insets.top]);
  const p = state.profile;
  const pro = locked(state);
  const adChoices = useAdChoices();
  const save = () => { f.save(); setSaved(true); closeModal(); };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView ref={scroll} contentContainerStyle={{ paddingHorizontal: 18, paddingTop: insets.top + 10, paddingBottom: insets.bottom + 28, gap: 22, maxWidth: 560, width: '100%', alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <IconButton name="close" label="Close" onPress={() => closeModal()} />
          <T w="extrabold" size={26} style={{ flex: 1 }}>Profile</T>
        </View>

        {(SIGN_IN || SELLS_PRO) && (
          <View style={{ gap: 10 }}>
            {SIGN_IN && <AccountRow />}
            {SELLS_PRO && (
              <LinkRow icon="star" title={state.pro.active ? 'Mohitly Pro is on' : 'Mohitly Pro'} note={state.pro.active ? 'Manage your subscription' : 'No ads, plus patterns, forecasts and the menu helper'} href="/pro" />
            )}
          </View>
        )}

        <View style={{ gap: 10 }}>
          <LinkRow icon="heart" title="Body report" note="What your numbers say, and what to change first" href="/body" />
          <LinkRow icon="bell" title="Reminders" note={state.reminders.on ? `On${state.reminders.custom.length ? ` · ${state.reminders.custom.length} of your own` : ''}` : 'Meals, water, medicine, weigh-ins'} href="/reminders" />
        </View>

        <Appear index={0}><Section title="You"><BasicsFields f={f} /></Section></Appear>
        <View onLayout={at('body')}><Section title="Body"><BodyFields f={f} /><ShapeFields f={f} /><BmiCard f={f} /></Section></View>
        <View onLayout={at('goal')}><Section title="Goal"><GoalFields f={f} /></Section></View>
        <View onLayout={at('activity')}>
          <Section title="Movement">
            <ActivityFields f={f} />
            {!f.d.work && <T size={12} color={C.muted} style={{ lineHeight: 18 }}>Your plan still uses the simple level you chose before. Answer these two and it gets more accurate.</T>}
          </Section>
        </View>
        <View onLayout={at('food')}><Section title="Food"><FoodFields f={f} /></Section></View>
        <View onLayout={at('health')}><Section title="Health"><HealthFields f={f} /></Section></View>
        <View onLayout={at('routine')}><Section title="Your day"><RoutineFields f={f} /></Section></View>

        <View style={{ gap: 12 }}>
          <PlanCard f={f} />
          <Button title={saved ? 'Saved' : 'Save'} icon="check" onPress={save} />
          <T size={11} color={C.muted} style={{ lineHeight: 16 }}>For adults. Ask a doctor before following a calorie plan if you are pregnant or breastfeeding, have a health condition, or have had an eating disorder.</T>
        </View>

        <Section title="Appearance">
          <Card style={{ gap: 14 }}>
            <Segmented label="Theme" value={state.theme} onChange={(v) => { tick(); dispatch({ type: 'theme', theme: v }); }} options={[
              { value: 'auto', label: 'Match phone' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' },
            ]} />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <T w="bold" size={13}>Keep the tab bar open</T>
                <T size={11} color={C.muted}>Off: it tucks into a small pill while you scroll down.</T>
              </View>
              <Toggle on={state.navPinned} label="Keep the tab bar open" onPress={() => { tick(); dispatch({ type: 'navPinned', on: !state.navPinned }); }} />
            </View>
          </Card>
        </Section>

        <Section title="Plan and insights">
          <LinkRow icon="spark" title="Your patterns" note="What your own data says about your sleep, food and energy" href="/insights" pro={pro} />
          <LinkRow icon="scale" title="Weekly check-in" note={p.learnedKcal ? 'Your plan is tuned to your own weigh-ins' : 'Tune your calories to what your body really uses'} href="/checkin" />
          <LinkRow icon="calendar" title="Weekly calorie bank" note={state.bank.on && !pro ? `On · ${state.bank.events.length} big day${state.bank.events.length === 1 ? '' : 's'} planned` : 'Save up for weddings and festivals'} href="/bank" pro={pro} />
          <LinkRow icon="clock" title="Fasting" note={state.fast ? 'A fast is running' : 'Navratri, Ekadashi, Ramadan or 16:8'} href="/fasting" />
          <LinkRow icon="image" title="Food memories" note="Your week in plate photos" href="/memories" />
          <LinkRow icon="chart" title="Future you" note="Your weight in 12 weeks, from what you really eat" href="/future" pro={pro} />
          <LinkRow icon="search" title="Menu helper" note="Photograph a restaurant menu for the best picks" href="/menu" pro={pro} />
          <LinkRow icon="drop" title="Chai and sugar" note={`Hidden sugar and caffeine · ${state.chaiSugarTsp} tsp a cup`} href="/sugar" />
          <LinkRow icon="target" title="Portion sizes" note="What a katori, roti and ladle look like" href="/portions" />
        </Section>

        <Section title="More">
          <LinkRow icon="folder" title="Backup and restore" note={state.backup.lastAt ? `Last backup ${new Date(state.backup.lastAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}` : 'Keep a copy in a folder you choose'} href="/backup" />
          <LinkRow icon="trophy" title="Achievements" note="Badges, points and rewards" href="/achievements" />
          <LinkRow icon="chart" title="Reports" note="Weekly, monthly and yearly summaries" href="/reports" />
          <LinkRow icon="info" title="Take the tour again" note="A minute on where everything is" onPress={() => { dispatch({ type: 'tourDone', done: false }); router.dismissTo('/'); }} />
          <LinkRow icon="shield" title="Privacy" note="What is stored, and how to erase it" href="/privacy" />
          {adChoices && <LinkRow icon="info" title="Ad choices" note="Change what you agreed to for ads" onPress={adChoices} />}
          <LinkRow icon="heart" title="About Mohitly" note="Version, photo credits and the maker" href="/about" />
        </Section>

        <MadeBy />
      </ScrollView>
      <StatusShield />
    </KeyboardAvoidingView>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <View style={{ gap: 10 }}><T w="extrabold" size={17}>{title}</T>{children}</View>;
}

/** The signed-in account with its last copy, or the way to sign in. */
function AccountRow() {
  const { state } = useStore();
  const status = useCloudStatus();
  const a = state.cloud.account;
  if (!a) return <LinkRow icon="user" title="Sign in with Google" note="Keeps your diary safe when you change phones" href="/login?from=profile" />;
  return (
    <PressScale onPress={() => router.push('/account' as Href)} accessibilityRole="button" accessibilityLabel={`Account ${a.email}`}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 20, padding: 14 }}>
      {a.photo ? <Image source={{ uri: a.photo }} style={{ width: 44, height: 44, borderRadius: 22 }} /> : (
        <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center' }}><T w="extrabold" size={18} color={C.onLime}>{(a.name || a.email).charAt(0).toUpperCase()}</T></View>
      )}
      <View style={{ flex: 1 }}>
        <T w="extrabold" size={14} numberOfLines={1}>{a.name || a.email}</T>
        <T size={11} color={status.error ? C.warn : C.muted} numberOfLines={1}>{status.busy ? 'Saving to your Google Drive…' : status.error ?? (state.cloud.lastAt ? `Saved to your Google Drive ${timeAgo(state.cloud.lastAt)}` : 'Waiting to save to your Google Drive')}</T>
      </View>
      <Icon name="chevron" size={16} color={C.navIdle} />
    </PressScale>
  );
}

function LinkRow({ icon, title, note, href, onPress, pro }: { icon: IconName; title: string; note: string; href?: string; onPress?: () => void; pro?: boolean }) {
  return (
    <PressScale onPress={onPress ?? (() => router.push(href as Href))} accessibilityRole="button"
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 20, padding: 14 }}>
      <View style={{ width: 40, height: 40, borderRadius: 14, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={19} color={C.ink} />
      </View>
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><T w="extrabold" size={14}>{title}</T>{pro && <ProTag />}</View>
        <T size={11} color={C.muted}>{note}</T>
      </View>
      <Icon name="chevron" size={16} color={C.navIdle} />
    </PressScale>
  );
}
