import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { healthPlatform } from './health/health';
import { todayKey } from './nutrition';
import { estimateNight } from './sleep';
import { useStore } from './store';

const AUTO_EVERY_MS = 10 * 60 * 1000;
let running: Promise<void> | null = null; // one sync at a time, whichever screen asks

/** Pulls wearable data (last 7 days) from the phone's health platform into the store, and keeps it
 *  fresh: it syncs when the app opens or comes back to the front, at most every 10 minutes. */
export function useHealthSync({ auto = false }: { auto?: boolean } = {}) {
  const { state, dispatch } = useStore();
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const platformId = healthPlatform.id;
  const device = platformId !== 'none' ? state.devices[platformId] : undefined;
  const connected = !!device?.connected;
  const appUse = useRef(state.appUse);
  useEffect(() => { appUse.current = state.appUse; }, [state.appUse]);

  const sync = useCallback(async () => {
    const id = healthPlatform.id;
    if (id === 'none') return;
    if (running) return running;
    setSyncing(true);
    setError(null);
    running = (async () => {
      try {
        if (healthPlatform.readDetails) {
          const d = await healthPlatform.readDetails();
          for (const [date, snapshot] of Object.entries(d.days)) dispatch({ type: 'health', date, snapshot });
          // Nights the band didn't record are estimated from phone movement and app use.
          const have = new Set(d.nights.map((n) => n.date));
          const estimates = Object.keys(d.days).filter((k) => !have.has(k))
            .map((k) => estimateNight(k, d.movement, appUse.current)).filter((n) => n !== null);
          dispatch({ type: 'sleepSync', nights: [...d.nights, ...estimates] });
          dispatch({ type: 'device', id, patch: { connected: true, lastSync: d.today.syncedAt, sources: d.sources, types: d.types } });
          const failed = d.types.filter((t) => t.status === 'error');
          if (failed.length === d.types.length && failed[0]) setError(failed[0].error ?? 'Could not read any data.');
        } else {
          const snapshot = await healthPlatform.readToday();
          dispatch({ type: 'health', date: todayKey(), snapshot });
          dispatch({ type: 'device', id, patch: { connected: true, lastSync: snapshot.syncedAt } });
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Sync failed');
      } finally {
        setSyncing(false);
        running = null;
      }
    })();
    return running;
  }, [dispatch]);

  const connect = useCallback(async () => {
    if (healthPlatform.id === 'none') return false;
    setError(null);
    if (healthPlatform.nativeModuleMissing()) {
      setError(`${healthPlatform.label} needs the installed Mohitly app; Expo Go can't read band data.`);
      return false;
    }
    if (!(await healthPlatform.isAvailable())) {
      setError(healthPlatform.id === 'health-connect' ? 'Install or update Health Connect from the Play Store first.' : 'Apple Health is not available on this device.');
      return false;
    }
    const ok = await healthPlatform.connect();
    if (!ok) { setError('Permission was not given. Tap the button again and allow the data you want to see.'); return false; }
    dispatch({ type: 'device', id: healthPlatform.id, patch: { connected: true } });
    await sync();
    return true;
  }, [dispatch, sync]);

  // Keep data fresh without the user having to press Sync.
  const lastSync = device?.lastSync;
  useEffect(() => {
    if (!auto || !connected) return;
    const maybe = () => {
      if (!lastSync || Date.now() - Date.parse(lastSync) > AUTO_EVERY_MS) sync();
    };
    maybe();
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') maybe(); });
    return () => sub.remove();
  }, [auto, connected, lastSync, sync]);

  return { platform: healthPlatform, connected, device, syncing, error, sync, connect, today: state.health[todayKey()] };
}
