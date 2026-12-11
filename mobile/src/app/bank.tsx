import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Backdrop } from '@/components/Art';
import { Field, num, Segmented } from '@/components/Field';
import { Glyph, GlyphTile, type GlyphName } from '@/components/Glyphs';
import { Icon } from '@/components/Icon';
import { Appear, PressScale, tick } from '@/components/Motion';
import { Button, Card, IconButton, Label, T, Toggle } from '@/components/ui';
import { BANK_WINDOW, bankDay, EVENT_KINDS, planEvent } from '@/lib/bank';
import { fmt, todayKey } from '@/lib/nutrition';
import { useStore, type BankEvent } from '@/lib/store';
import { C } from '@/theme/tokens';

const KIND_GLYPH: Record<BankEvent['kind'], GlyphName> = { wedding: 'sparkle', festival: 'sun', party: 'cake', trip: 'compass', other: 'calendar' };
const nice = (key: string) => new Date(`${key}T12:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });

export default function Bank() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { state, dispatch } = useStore();
  const [adding, setAdding] = useState(false);
  const day = bankDay(state);
  const today = todayKey();
  const upcoming = state.bank.events.filter((e) => e.date >= today);
  const past = state.bank.events.filter((e) => e.date < today).slice(-5).reverse();

  // The next seven days with their targets, for the strip.
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() + i);
    const k = todayKey(d);
    return { k, d, ...bankDay(state, k) };
  });
  const maxT = Math.max(...week.map((w) => w.target));

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Backdrop variant="today" width={width} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 18, paddingTop: insets.top + 10, paddingBottom: insets.bottom + 24, gap: 12, maxWidth: 560, width: '100%', alignSelf: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <IconButton name="back" label="Back" onPress={() => router.back()} />
          <View style={{ flex: 1 }}><Label>Plan ahead</Label><T w="extrabold" size={26}>Calorie bank</T></View>
        </View>

        <Appear index={0}>
          <Card tone="ink" style={{ gap: 14, padding: 18 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center' }}>
                <Glyph name="piggy" size={28} color={C.onLime} />
              </View>
              <View style={{ flex: 1 }}>
                <T w="extrabold" size={16} color="#fff">Enjoy the big days</T>
                <T size={12} color="#C9CDD2" style={{ lineHeight: 17 }}>Add a wedding or festival and save a little on the {BANK_WINDOW} days before it, so the week still adds up.</T>
              </View>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 14, padding: 12 }}>
              <T w="bold" size={13} color="#fff">Use the calorie bank</T>
              <Toggle on={state.bank.on} label="Use the calorie bank" onPress={() => { tick(); dispatch({ type: 'bank', on: !state.bank.on }); }} />
            </View>
          </Card>
        </Appear>

        {state.bank.on && (
          <Appear index={1}>
            <Card style={{ gap: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
                <T w="extrabold" size={15}>Next 7 days</T>
                <T w="bold" size={12} color={C.muted}>usual {fmt(day.base)} kcal</T>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6, height: 120 }}>
                {week.map((w, i) => {
                  const h = Math.max(10, (w.target / maxT) * 92);
                  const color = w.treat ? '#FFB347' : w.cut ? C.limeEdge : C.track;
                  return (
                    <View key={w.k} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
                      <T w="bold" size={9} color={w.cut || w.treat ? C.ink : C.muted}>{fmt(w.target)}</T>
                      <View style={{ width: '100%', height: h, borderRadius: 8, backgroundColor: color }} />
                      <T w={i === 0 ? 'extrabold' : 'semibold'} size={10} color={i === 0 ? C.ink : C.muted}>{i === 0 ? 'Today' : w.d.toLocaleDateString('en-IN', { weekday: 'short' })}</T>
                    </View>
                  );
                })}
              </View>
              <View style={{ flexDirection: 'row', gap: 14 }}>
                {[[C.limeEdge, 'Saving'], ['#FFB347', 'Big day'], [C.track, 'Usual']].map(([c, l]) => (
                  <View key={l} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                    <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: c }} /><T w="semibold" size={11} color={C.muted}>{l}</T>
                  </View>
                ))}
              </View>
            </Card>
          </Appear>
        )}

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 }}>
          <T w="extrabold" size={17}>Big days</T>
          {!adding && (
            <PressScale onPress={() => setAdding(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 36, paddingHorizontal: 14, borderRadius: 18, backgroundColor: C.inverse }}>
              <Icon name="plus" size={15} color={C.lime} /><T w="extrabold" size={12} color="#fff">Add</T>
            </PressScale>
          )}
        </View>

        {adding && <EventEditor onDone={() => setAdding(false)} />}

        {upcoming.length === 0 && !adding && (
          <Card style={{ alignItems: 'center', gap: 8, paddingVertical: 22 }}>
            <Glyph name="calendar" size={36} color={C.muted} />
            <T w="bold" size={14}>No big days planned</T>
            <T size={12} color={C.muted} style={{ textAlign: 'center' }}>Add Diwali, a friend’s wedding or a birthday dinner.</T>
          </Card>
        )}

        {upcoming.map((e, i) => <EventCard key={e.id} e={e} index={i} />)}

        {past.length > 0 && (
          <>
            <T w="extrabold" size={14} color={C.muted} style={{ marginTop: 6 }}>Past</T>
            {past.map((e) => (
              <View key={e.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 4 }}>
                <Glyph name={KIND_GLYPH[e.kind]} size={18} color={C.muted} />
                <T w="semibold" size={13} color={C.muted} style={{ flex: 1 }}>{e.name}</T>
                <T size={12} color={C.muted}>{nice(e.date)}</T>
              </View>
            ))}
          </>
        )}

        <T size={11} color={C.muted} style={{ lineHeight: 16, paddingHorizontal: 4 }}>
          Days you have already logged count what you really left unspent. A day is never cut by more than a fifth, so you are not asked to starve before a party.
        </T>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function EventCard({ e, index }: { e: BankEvent; index: number }) {
  const { state, dispatch } = useStore();
  const p = planEvent(state, e);
  const pct = e.extraKcal ? p.banked / e.extraKcal : 0;
  return (
    <Appear index={index + 2}>
      <Card style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <GlyphTile name={KIND_GLYPH[e.kind]} size={44} tint="#FFE9C7" ink="#8A5200" />
          <View style={{ flex: 1 }}>
            <T w="extrabold" size={15}>{e.name}</T>
            <T size={12} color={C.muted}>{nice(e.date)} · {p.daysAway === 0 ? 'today' : p.daysAway === 1 ? 'tomorrow' : `in ${p.daysAway} days`} · +{fmt(e.extraKcal)} kcal</T>
          </View>
          <Pressable hitSlop={10} accessibilityRole="button" accessibilityLabel={`Remove ${e.name}`} onPress={() => dispatch({ type: 'bankEventRemove', id: e.id })}>
            <Icon name="close" size={16} color={C.muted} />
          </Pressable>
        </View>
        <View style={{ gap: 6 }}>
          <View style={{ height: 8, borderRadius: 4, backgroundColor: C.track, overflow: 'hidden' }}>
            <View style={{ width: `${Math.min(100, pct * 100)}%`, height: 8, borderRadius: 4, backgroundColor: C.limeEdge }} />
          </View>
          <T size={12} color={C.muted}>
            {p.daysAway === 0
              ? `Enjoy it: today’s target is ${fmt(e.extraKcal)} kcal higher.`
              : p.daysAway > BANK_WINDOW
                ? `Saving starts ${nice(new Date(new Date(`${e.date}T12:00:00`).getTime() - BANK_WINDOW * 86_400_000).toISOString().slice(0, 10))}.`
                : `${fmt(p.banked)} saved so far. About ${fmt(p.perDay)} kcal less a day until then${p.shortBy ? `; ${fmt(p.shortBy)} kcal will not fit, which is fine` : ''}.`}
          </T>
        </View>
      </Card>
    </Appear>
  );
}

function EventEditor({ onDone }: { onDone: () => void }) {
  const { state, dispatch } = useStore();
  const [kind, setKind] = useState<BankEvent['kind']>('wedding');
  const [name, setName] = useState('');
  const [days, setDays] = useState(3);
  const [kcal, setKcal] = useState('1200');
  const date = (() => { const d = new Date(); d.setDate(d.getDate() + days); return todayKey(d); })();
  const extra = num(kcal);
  const ok = Number.isFinite(extra) && extra >= 100 && extra <= 4000;
  return (
    <Card style={{ gap: 14 }}>
      <Segmented label="What is it" value={kind} options={EVENT_KINDS.map((k) => ({ value: k.value, label: k.label }))}
        onChange={(v) => { setKind(v); setKcal(String(EVENT_KINDS.find((k) => k.value === v)!.kcal)); }} />
      <Field label="Name" value={name} onChange={setName} placeholder={kind === 'wedding' ? 'Priya’s wedding' : kind === 'festival' ? 'Diwali' : 'Birthday dinner'} />
      <View style={{ gap: 6 }}>
        <T w="bold" size={12} color={C.muted}>When</T>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.bg, borderRadius: 14, padding: 8 }}>
          <IconButton name="minus" label="A day earlier" size={36} onPress={() => setDays((d) => Math.max(0, d - 1))} />
          <T w="extrabold" size={15} style={{ flex: 1, textAlign: 'center' }}>{nice(date)}</T>
          <IconButton name="plus" label="A day later" size={36} onPress={() => setDays((d) => Math.min(60, d + 1))} />
        </View>
      </View>
      <Field label="Extra calories on the day" value={kcal} onChange={setKcal} keyboard="number-pad" suffix="kcal" />
      <T size={11} color={C.muted}>A wedding buffet is often 1,000 to 1,500 kcal over a normal day; a festival lunch 600 to 900.</T>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button title="Cancel" tone="white" onPress={onDone} style={{ flex: 1 }} />
        <Button title="Add" disabled={!ok} style={{ flex: 1 }} onPress={() => {
          dispatch({ type: 'bankEvent', event: { id: `ev-${date}-${Math.round(extra)}-${state.bank.events.length}`, date, kind, name: name.trim() || EVENT_KINDS.find((k) => k.value === kind)!.label, extraKcal: Math.round(extra) } });
          if (!state.bank.on) dispatch({ type: 'bank', on: true });
          onDone();
        }} />
      </View>
    </Card>
  );
}
