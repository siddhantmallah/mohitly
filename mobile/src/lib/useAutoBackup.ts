import { useEffect, useRef } from 'react';
import { AppState as RNAppState } from 'react-native';
import { writeBackup } from './backup';
import { useStore } from './store';

const DAY = 24 * 3600 * 1000;

/** Once a day, quietly refresh the backup in the folder the user chose. */
export function useAutoBackup() {
  const { state, dispatch } = useStore();
  const latest = useRef(state);
  useEffect(() => { latest.current = state; }, [state]);

  useEffect(() => {
    const run = () => {
      const s = latest.current;
      const { dirUri, lastAt, auto } = s.backup;
      if (!dirUri || !auto || s.meals.length === 0) return;
      if (lastAt && Date.now() - Date.parse(lastAt) < DAY) return;
      writeBackup(s, dirUri)
        .then((r) => dispatch({ type: 'backup', patch: { lastAt: r.at } }))
        .catch(() => {}); // the Backup screen shows how old the last backup is
    };
    const t = setTimeout(run, 4000);
    const sub = RNAppState.addEventListener('change', (st) => { if (st === 'background') run(); });
    return () => { clearTimeout(t); sub.remove(); };
  }, [dispatch]);
}
