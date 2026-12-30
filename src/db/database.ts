import type { SQLiteDatabase } from 'expo-sqlite';
import { MIGRATIONS } from './schema';

export const DB_NAME = 'mib-daily-note.db';

export async function migrate(db: SQLiteDatabase) {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA secure_delete = ON;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  for (let v = row?.user_version ?? 0; v < MIGRATIONS.length; v++) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(MIGRATIONS[v]);
      await db.execAsync(`PRAGMA user_version = ${v + 1}`);
    });
  }
  // Trash keeps notes for 30 days.
  await db.runAsync('DELETE FROM notes WHERE deleted_at < ?', Date.now() - 30 * 86400000);
}

export const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
