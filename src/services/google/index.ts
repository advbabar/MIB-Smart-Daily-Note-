import type { SQLiteDatabase } from 'expo-sqlite';
import { loadSettings, saveSetting } from '../../db/settings';
import { googleApi, signIn, signOut } from './client';
import { syncCalendar } from './syncEngine';

let running: Promise<void> | null = null;
let again = false;

/** One sync at a time. A request made during a sync causes one more pass. Errors are stored, not thrown. */
export function sync(db: SQLiteDatabase): Promise<void> {
  if (running) { again = true; return running; }
  running = (async () => {
    do {
      again = false;
      if (!(await loadSettings(db)).googleEmail) return;
      let error: string | null = null;
      try { await syncCalendar(db, await googleApi()); }
      catch (e) { error = (e as Error).message; }
      await db.runAsync(
        `INSERT INTO sync_state (calendar_id, last_error) VALUES ('primary', ?)
         ON CONFLICT (calendar_id) DO UPDATE SET last_error = excluded.last_error`, error,
      );
    } while (again);
  })().finally(() => { running = null; });
  return running;
}

export type SyncStatus = { last_synced_at: number | null; conflicts: number; last_error: string | null };
export const syncStatus = (db: SQLiteDatabase) =>
  db.getFirstAsync<SyncStatus>("SELECT last_synced_at, conflicts, last_error FROM sync_state WHERE calendar_id = 'primary'");
export const dismissConflicts = (db: SQLiteDatabase) => db.runAsync('UPDATE sync_state SET conflicts = 0');

export async function connect(db: SQLiteDatabase) {
  const email = await signIn();
  if (!email) return false;
  await saveSetting(db, 'googleEmail', email);
  await sync(db);
  return true;
}

/** Removes Google's events from this phone. Nothing is deleted in Google Calendar. */
export async function disconnect(db: SQLiteDatabase) {
  again = false;
  await running;
  await saveSetting(db, 'googleEmail', '');
  await signOut();
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM events WHERE google_event_id IS NOT NULL');
    await db.runAsync('DELETE FROM sync_state');
  });
}
