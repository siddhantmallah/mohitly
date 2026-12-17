import { router, type Href } from 'expo-router';
import { useEffect, useRef } from 'react';
import { AppState as RNAppState } from 'react-native';
import { onTap, onTime, schedule } from './notify';
import { todayKey } from './nutrition';
import { planReminders, repeatingReminders } from './reminders';
import { useStore } from './store';

/** Keeps the phone's reminder list in step with the diary. Runs for the whole app, so signing out or
 *  erasing empties the list too. */
export function useReminders() {
  const { state } = useStore();
  const latest = useRef(state);
  useEffect(() => { latest.current = state; }, [state]);
  const last = useRef('');

  const { reminders, meals, waterMl, vitals, fast, profile, backup } = state;
  useEffect(() => {
    const run = async () => {
      const exact = await onTime().catch(() => null); // allowing it later must set the alarms again
      const s = latest.current;
      const list = planReminders(s), rep = repeatingReminders(s.reminders);
      const key = JSON.stringify([list.map((x) => [x.key, x.at.getTime(), x.title]), rep, exact]);
      if (key === last.current) return;
      last.current = key;
      schedule(list, rep).catch(() => { last.current = ''; });
    };
    const t = setTimeout(run, 1200);
    const sub = RNAppState.addEventListener('change', (x) => { if (x === 'active') run(); });
    return () => { clearTimeout(t); sub.remove(); };
  }, [reminders, meals, waterMl, vitals, fast, profile, backup]);
}

/** Opens the right screen when a reminder is tapped. */
export function useReminderTaps() {
  const { dispatch } = useStore();
  useEffect(() => onTap((url, action) => {
    if (action === 'glass') dispatch({ type: 'water', date: todayKey(), deltaMl: 250 });
    if (action === 'glass' || url === '/') router.navigate('/');
    else router.push(url as Href);
  }), [dispatch]);
}
