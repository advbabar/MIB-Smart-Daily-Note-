import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { sync } from '../services/google';

/** Runs `load` when the screen gains focus and when `key` changes. Pass a stable key. */
export function useLoad<T>(load: () => Promise<T>, key: string) {
  const [data, setData] = useState<T | null>(null);
  const [version, setVersion] = useState(0);
  useFocusEffect(
    useCallback(() => {
      let live = true;
      load().then((d) => live && setData(d)).catch((e) => console.error(e));
      return () => { live = false; };
      // `load` is recreated on every render; `key` and `version` say when to run it again.
    }, [key, version]),
  );
  return [data, () => setVersion((v) => v + 1)] as const;
}

/** Syncs with Google when the screen gains focus, then refreshes it. Returns a "sync now" function. */
export function useSync(reload: () => void) {
  const db = useSQLiteContext();
  const run = useCallback(() => { sync(db).then(reload).catch(console.error); }, [db]);
  useFocusEffect(useCallback(() => { run(); }, [run]));
  return run;
}
