// What to be reminded of and when. Everything is scheduled on the phone itself.
import { useEffect, useRef, useState } from 'react';
import { AppState, Linking, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Field, MultiChips, Segmented } from '@/components/Field';
import { Icon } from '@/components/Icon';
import { Appear, PressScale, tick } from '@/components/Motion';
import { TimeRuler } from '@/components/ProfileFields';
import { Sheet, type SheetRef } from '@/components/Sheet';
import { Button, Card, IconButton, StatusShield, T, Toggle } from '@/components/ui';
import { closeModal } from '@/lib/nav';
import { allowed, askOnTime, askPermission, onTime, sendTest } from '@/lib/notify';
import { clockLabel, isOn, REMINDERS, timeOf, type CustomReminder, type ReminderId } from '@/lib/reminders';
import { newId, useStore } from '@/lib/store';
import { C } from '@/theme/tokens';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const EVERY = [0, 1, 2, 3, 4, 5, 6];
const daysText = (d: number[]) => (d.length === 7 ? 'Every day' : [...d].sort().map((x) => DAYS[x]).join(', '));
type Editing = { kind: 'time'; id: ReminderId; title: string } | { kind: 'water' } | { kind: 'custom'; item: CustomReminder; fresh: boolean };

export default function Reminders() {
  const insets = useSafeAreaInsets();
  const { state, dispatch } = useStore();
  const r = state.reminders;
  const [blocked, setBlocked] = useState(false);
  const [exact, setExact] = useState<boolean | null>(null);
  const [edit, setEdit] = useState<Editing | null>(null);
  const patch = (p: Partial<typeof r>) => dispatch({ type: 'reminders', patch: p });

  // Notifications can be switched off in the phone's settings while reminders are on here.
  const on = r.on;
  useEffect(() => {
    const check = () => {
      if (on) allowed().then((ok) => setBlocked(!ok));
      onTime().then(setExact).catch(() => {});
    };
    check();
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') check(); });
    return () => sub.remove();
  }, [on]);

  const master = async () => {
    tick();
    if (on) { patch({ on: false }); return; }
    const ok = await askPermission();
    setBlocked(!ok);
    patch({ on: ok });
    if (ok) sendTest().catch(() => {});
  };
  const flip = (id: ReminderId) => { tick(); patch({ off: r.off.includes(id) ? r.off.filter((x) => x !== id) : [...r.off, id] }); };
  const addOwn = () => setEdit({ kind: 'custom', fresh: true, item: { id: newId(), title: '', at: 9 * 60, days: EVERY, on: true } });

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingTop: insets.top + 10, paddingBottom: insets.bottom + 28, gap: 14, maxWidth: 560, width: '100%', alignSelf: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <IconButton name="back" label="Back" onPress={() => closeModal()} />
          <T w="extrabold" size={26} style={{ flex: 1 }}>Reminders</T>
        </View>

        <Appear index={0}>
          <Card style={{ padding: 18, gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 46, height: 46, borderRadius: 18, backgroundColor: on ? C.lime : C.bg, alignItems: 'center', justifyContent: 'center' }}><Icon name="bell" size={22} color={on ? C.onLime : C.muted} /></View>
              <View style={{ flex: 1 }}>
                <T w="extrabold" size={16}>{on ? 'Reminders are on' : 'Turn on reminders'}</T>
                <T size={12} color={C.muted} style={{ lineHeight: 17 }}>They stop by themselves once a thing is done, so you are never nagged about a meal you already logged.</T>
              </View>
              <Toggle on={on} label="Reminders" onPress={master} />
            </View>
            {blocked && (
              <View style={{ gap: 10 }}>
                <T w="semibold" size={13} color={C.warn} style={{ lineHeight: 19 }}>Your phone is blocking notifications from Mohitly.</T>
                <Button title="Open phone settings" tone="white" style={{ backgroundColor: C.bg }} onPress={() => Linking.openSettings()} />
              </View>
            )}
            {on && !blocked && exact === false && (
              <View style={{ gap: 10, borderTopWidth: 1, borderTopColor: C.line, paddingTop: 12 }}>
                <T size={13} color={C.muted} style={{ lineHeight: 19 }}>To save battery, your phone may show these up to an hour late. For medicine, let Mohitly be on time.</T>
                <Button title="Show them on time" tone="white" style={{ backgroundColor: C.bg }} onPress={() => askOnTime().then(setExact).catch(() => Linking.openSettings())} />
              </View>
            )}
          </Card>
        </Appear>

        <View style={{ gap: 14, opacity: on ? 1 : 0.45 }} pointerEvents={on ? 'auto' : 'none'}>
          <Appear index={1}>
            <Card style={{ padding: 18, gap: 4 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <T w="extrabold" size={17}>Your own</T>
                <PressScale accessibilityRole="button" onPress={addOwn} style={{ height: 38, borderRadius: 19, paddingHorizontal: 14, backgroundColor: C.bg, justifyContent: 'center' }}><T w="extrabold" size={13}>Add</T></PressScale>
              </View>
              {r.custom.length === 0 && <T size={13} color={C.muted} style={{ lineHeight: 19 }}>Medicine, vitamins, a blood test, a walk with a friend. The title shows on your lock screen, so word it the way you like.</T>}
              {r.custom.map((c, i) => (
                <View key={c.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: C.line }}>
                  <PressScale accessibilityRole="button" accessibilityLabel={`Change ${c.title}`} onPress={() => setEdit({ kind: 'custom', item: c, fresh: false })} style={{ flex: 1, gap: 2 }}>
                    <T w="bold" size={14}>{c.title}</T>
                    <T size={12} color={C.muted}>{clockLabel(c.at)} · {daysText(c.days)}</T>
                  </PressScale>
                  <Toggle on={c.on} label={c.title} onPress={() => { tick(); patch({ custom: r.custom.map((x) => (x.id === c.id ? { ...x, on: !x.on } : x)) }); }} />
                </View>
              ))}
            </Card>
          </Appear>

          {(['Food', 'Body', 'Plan'] as const).map((g, gi) => (
            <Appear key={g} index={gi + 2}>
              <Card style={{ padding: 18, gap: 4 }}>
                <T w="extrabold" size={17}>{g === 'Food' ? 'Food and water' : g === 'Body' ? 'Body and sleep' : 'Plan'}</T>
                {REMINDERS.filter((x) => x.group === g).map((x, i) => {
                  const active = isOn(r, x.id) || (!on && !r.off.includes(x.id));
                  const when = x.id === 'water' ? `Every ${r.waterEvery === 1.5 ? '1½' : r.waterEvery} hours` : x.timed ? `${x.id === 'weigh' || x.id === 'week' ? `${DAYS[r.weighDay]} ` : ''}${clockLabel(timeOf(r, x.id))}` : null;
                  return (
                    <View key={x.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: C.line }}>
                      <View style={{ flex: 1, gap: 2 }}>
                        <T w="bold" size={14}>{x.title}</T>
                        <T size={12} color={C.muted} style={{ lineHeight: 17 }}>{x.note}</T>
                      </View>
                      {when && active && (
                        <PressScale accessibilityRole="button" accessibilityLabel={`${x.title}: ${when}. Change`} onPress={() => setEdit(x.id === 'water' ? { kind: 'water' } : { kind: 'time', id: x.id, title: x.title })}
                          style={{ backgroundColor: C.bg, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 8 }}><T w="extrabold" size={12}>{when}</T></PressScale>
                      )}
                      <Toggle on={active} label={x.title} onPress={() => flip(x.id)} />
                    </View>
                  );
                })}
              </Card>
            </Appear>
          ))}
        </View>
        <T size={12} color={C.muted} style={{ lineHeight: 18, paddingHorizontal: 4 }}>Reminders are made on this phone and stay vague on the lock screen: no weights, readings or calories. Phones in battery saver may show them a few minutes late.</T>
      </ScrollView>
      <StatusShield />
      <EditSheet key={edit ? (edit.kind === 'custom' ? edit.item.id : edit.kind === 'time' ? edit.id : 'water') : 'none'} edit={edit} onClose={() => setEdit(null)} />
    </View>
  );
}

function EditSheet({ edit, onClose }: { edit: Editing | null; onClose: () => void }) {
  const { state, dispatch } = useStore();
  const r = state.reminders;
  const sheet = useRef<SheetRef>(null);
  const [at, setAt] = useState(edit?.kind === 'custom' ? edit.item.at : edit?.kind === 'time' ? timeOf(r, edit.id) : 0);
  const [title, setTitle] = useState(edit?.kind === 'custom' ? edit.item.title : '');
  const [days, setDays] = useState(edit?.kind === 'custom' ? edit.item.days : EVERY);
  const [every, setEvery] = useState(String(r.waterEvery));
  const [day, setDay] = useState(String(r.weighDay));
  if (!edit) return null;
  const patch = (p: Partial<typeof r>) => dispatch({ type: 'reminders', patch: p });
  const weekly = edit.kind === 'time' && (edit.id === 'weigh' || edit.id === 'week');
  const ok = edit.kind !== 'custom' || (title.trim().length > 0 && days.length > 0);
  const save = () => sheet.current?.close(() => {
    if (edit.kind === 'water') patch({ waterEvery: Number(every) });
    else if (edit.kind === 'time') patch({ times: { ...r.times, [edit.id]: at }, ...(weekly ? { weighDay: Number(day) } : null) });
    else { const item = { ...edit.item, title: title.trim(), at, days }; patch({ custom: edit.fresh ? [...r.custom, item] : r.custom.map((x) => (x.id === item.id ? item : x)) }); }
  });
  return (
    <Sheet ref={sheet} visible onClose={onClose}>
      <T w="extrabold" size={22}>{edit.kind === 'custom' ? (edit.fresh ? 'New reminder' : 'Change reminder') : edit.kind === 'water' ? 'Water' : edit.title}</T>
      <View style={{ backgroundColor: C.bg, borderRadius: 24, padding: 12, gap: 14 }}>
        {edit.kind === 'custom' && <Field label="What should it say?" value={title} onChange={setTitle} placeholder="Evening tablet" />}
        {edit.kind === 'water' ? (
          <Segmented label="Remind me every" value={every} onChange={(v) => { tick(); setEvery(v); }} options={[{ value: '1', label: '1 hour' }, { value: '1.5', label: '1½ hours' }, { value: '2', label: '2 hours' }, { value: '3', label: '3 hours' }]} />
        ) : <TimeRuler label="Time" value={at} onChange={setAt} />}
        {weekly && <Segmented label="Day, for the weigh-in and the weekly summary" value={day} onChange={(v) => { tick(); setDay(v); }} options={DAYS.map((l, i) => ({ value: String(i), label: l }))} />}
        {edit.kind === 'custom' && <MultiChips label="Days" value={days.map(String)} onChange={(v) => setDays(v.map(Number))} options={DAYS.map((l, i) => ({ value: String(i), label: l }))} />}
      </View>
      <Button title="Save" icon="check" disabled={!ok} onPress={save} />
      {edit.kind === 'custom' && !edit.fresh && (
        <Button title="Delete reminder" tone="white" style={{ backgroundColor: C.bg }} onPress={() => sheet.current?.close(() => patch({ custom: r.custom.filter((x) => x.id !== edit.item.id) }))} />
      )}
    </Sheet>
  );
}
