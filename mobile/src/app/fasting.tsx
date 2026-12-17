import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Backdrop } from '@/components/Art';
import { FoodThumb } from '@/components/FoodThumb';
import { Glyph, GlyphTile } from '@/components/Glyphs';
import { Icon } from '@/components/Icon';
import { Appear, PressScale, tap, tick } from '@/components/Motion';
import { Ring } from '@/components/Ring';
import { Button, Card, IconButton, Label, T } from '@/components/ui';
import { bmi } from '@/lib/body';
import { useTicker } from '@/lib/healthLabels';
import { fastDef, fastEnd, FASTS, STAGES, type FastDef } from '@/lib/fasting';
import { todayKey } from '@/lib/nutrition';
import { useStore, type FastMode } from '@/lib/store';
import { C } from '@/theme/tokens';

const hhmm = (ms: number) => {
  const m = Math.max(0, Math.round(ms / 60000));
  return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`;
};
const clock = (d: Date) => d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });

export default function Fasting() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { state, dispatch } = useStore();
  const now = useTicker(30_000);
  const [pick, setPick] = useState<FastMode>(state.fast?.mode ?? 'if16');
  const [endShift, setEndShift] = useState(0);
  const f = state.fast;
  const def = fastDef(f?.mode ?? pick);

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Backdrop variant="sleep" width={width} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingTop: insets.top + 10, paddingBottom: insets.bottom + 24, gap: 12, maxWidth: 560, width: '100%', alignSelf: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <IconButton name="back" label="Back" onPress={() => router.back()} />
          <View style={{ flex: 1 }}><Label>Vrat, roza or 16:8</Label><T w="extrabold" size={26}>Fasting</T></View>
        </View>

        {f ? <Active now={now} /> : (
          <>
            <Appear index={0}><T w="extrabold" size={15}>Choose a fast</T></Appear>
            <Appear index={1} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              {FASTS.map((x) => {
                const on = x.mode === pick;
                return (
                  <PressScale key={x.mode} onPress={() => { tick(); setPick(x.mode); setEndShift(0); }} accessibilityRole="radio" accessibilityState={{ checked: on }}
                    style={{ width: '48%', flexGrow: 1, minHeight: 92, borderRadius: 20, padding: 14, gap: 6, backgroundColor: on ? C.inverse : C.card }}>
                    <Glyph name={x.glyph} size={24} color={on ? C.lime : C.ink} />
                    <T w="extrabold" size={15} color={on ? '#fff' : C.ink}>{x.name}</T>
                    <T size={11} color={on ? '#C9CDD2' : C.muted} numberOfLines={2}>{x.short}</T>
                  </PressScale>
                );
              })}
            </Appear>
            <Start def={def} endShift={endShift} setEndShift={setEndShift} now={now}
              onStart={(until) => { tap(); dispatch({ type: 'fast', fast: { mode: def.mode, since: new Date(now).toISOString(), until } }); }} />
          </>
        )}

        <Guide def={def} />
      </ScrollView>
    </View>
  );
}

function Start({ def, endShift, setEndShift, now, onStart }: { def: FastDef; endShift: number; setEndShift: (f: (n: number) => number) => void; now: number; onStart: (until?: string) => void }) {
  const p = useStore().state.profile;
  const under = p.isSet && bmi(p.weightKg, p.heightCm) < 18.5;
  const end = def.hours
    ? new Date(now + def.hours * 3_600_000)
    : (() => { const d = new Date(now); d.setHours(0, 0, 0, 0); return new Date(d.getTime() + ((def.endsAt ?? 19) * 60 + endShift) * 60_000); })();
  return (
    <Card style={{ gap: 12 }}>
      <T size={13} color={C.muted} style={{ lineHeight: 19 }}>{def.about}</T>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.bg, borderRadius: 14, padding: 8 }}>
        {!def.hours && <IconButton name="minus" label="15 minutes earlier" size={36} onPress={() => setEndShift((n) => n - 15)} />}
        <View style={{ flex: 1, alignItems: 'center' }}>
          <T w="bold" size={11} color={C.muted}>{def.mode === 'ramadan' ? 'Iftar at' : 'Ends at'}</T>
          <T w="extrabold" size={17}>{clock(end)}{end.getDate() !== new Date(now).getDate() ? ' tomorrow' : ''}</T>
        </View>
        {!def.hours && <IconButton name="plus" label="15 minutes later" size={36} onPress={() => setEndShift((n) => n + 15)} />}
      </View>
      {under && <T w="semibold" size={12} color={C.warn} style={{ lineHeight: 18 }}>Your weight is under the healthy range for your height. Fasting can make that worse: please ask a doctor first.</T>}
      <Button title={`Start ${def.name}`} icon="clock" onPress={() => onStart(def.hours ? undefined : end.toISOString())} />
    </Card>
  );
}

function Active({ now }: { now: number }) {
  const { state, dispatch } = useStore();
  const f = state.fast!;
  const def = fastDef(f.mode);
  const since = new Date(f.since).getTime();
  const end = fastEnd(f).getTime();
  const done = now >= end;
  const progress = Math.min(1, (now - since) / (end - since));
  const hours = (now - since) / 3_600_000;
  const stage = [...STAGES].reverse().find((s) => hours >= s.h)!;
  const broke = def.breaks
    ? state.meals.filter((m) => new Date(m.at).getTime() >= since && todayKey(new Date(m.at)) === todayKey()).flatMap((m) => m.items).filter((i) => def.breaks!.test(i.name))
    : [];

  return (
    <>
      <Appear index={0}>
        <Card tone="ink" style={{ padding: 20, gap: 16, alignItems: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'stretch' }}>
            <Glyph name={def.glyph} size={20} color={C.lime} />
            <T w="extrabold" size={14} color="#fff" style={{ flex: 1 }}>{def.name}</T>
            <T w="semibold" size={12} color="#A9AEB6">since {clock(new Date(since))}</T>
          </View>
          <Ring size={190} stroke={16} progress={progress} color={done ? '#55C98F' : C.lime} track="rgba(255,255,255,0.09)">
            <T w="bold" size={11} color="#A9AEB6">{done ? 'Fast complete' : 'Time left'}</T>
            <T w="extrabold" size={30} color="#fff">{done ? hhmm(now - since) : hhmm(end - now)}</T>
            <T w="semibold" size={11} color="#A9AEB6">{done ? 'fasted' : `ends ${clock(new Date(end))}`}</T>
          </Ring>
          {def.hours && (
            <View style={{ alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 14, padding: 12 }}>
              <Icon name="bolt" size={18} color={C.lime} />
              <View style={{ flex: 1 }}>
                <T w="extrabold" size={13} color="#fff">{stage.title}</T>
                <T size={11} color="#C9CDD2">{stage.body}</T>
              </View>
            </View>
          )}
          <Button title={done ? 'Finish' : 'End fast now'} tone={done ? 'lime' : 'white'} style={{ alignSelf: 'stretch' }}
            onPress={() => { tick(); dispatch({ type: 'fast', fast: null }); }} />
        </Card>
      </Appear>

      {broke.length > 0 && (
        <Appear index={1}>
          <Card style={{ gap: 10, borderWidth: 1.5, borderColor: C.warn }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <GlyphTile name="bolt" size={36} tint="#FDE7DC" ink="#B4470A" />
              <T w="extrabold" size={14} style={{ flex: 1 }}>Not usually eaten on {def.name}</T>
            </View>
            {broke.slice(0, 4).map((i, k) => (
              <View key={`${i.name}-${k}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <FoodThumb name={i.name} size={30} radius={9} />
                <T w="semibold" size={13} style={{ flex: 1 }}>{i.name}</T>
              </View>
            ))}
            <T size={11} color={C.muted}>Only a reminder: customs differ between families.</T>
          </Card>
        </Appear>
      )}
    </>
  );
}

function Guide({ def }: { def: FastDef }) {
  const block = (title: string, items: string[], icon: 'check' | 'close' | 'bolt', color: string) => (
    <View style={{ gap: 8 }}>
      <T w="extrabold" size={13}>{title}</T>
      {items.map((x) => (
        <View key={x} style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: color, alignItems: 'center', justifyContent: 'center', marginTop: 1 }}>
            <Icon name={icon} size={11} color="#fff" />
          </View>
          <T size={13} style={{ flex: 1, lineHeight: 19 }}>{x}</T>
        </View>
      ))}
    </View>
  );
  return (
    <Card style={{ gap: 16 }}>
      {block('Good to eat', def.eat, 'check', C.good)}
      {block('Leave out', def.avoid, 'close', C.warn)}
      {block('Tips', def.tips, 'bolt', '#6B7BD6')}
      <T size={11} color={C.muted} style={{ lineHeight: 16 }}>Talk to a doctor before fasting if you are pregnant or breastfeeding, diabetic, on medication, underweight, or have had an eating disorder. Stop if you feel faint or unwell.</T>
    </Card>
  );
}
