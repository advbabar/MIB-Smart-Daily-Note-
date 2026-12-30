import { File } from 'expo-file-system';
import type { SQLiteDatabase } from 'expo-sqlite';
import { exportDir, shareFile } from '../lib/export/pdf';

const TABLES = ['note_tags', 'note_links', 'events', 'notes', 'tags', 'sync_state', 'settings'] as const;

export async function deleteAllData(db: SQLiteDatabase) {
  await db.withTransactionAsync(async () => {
    for (const t of TABLES) await db.runAsync(`DELETE FROM ${t}`);
  });
  await db.execAsync('VACUUM; PRAGMA wal_checkpoint(TRUNCATE);');
  exportDir().delete();
}

/** Unencrypted JSON copy of everything on the device. Restore is planned for Phase 2. */
export async function shareBackup(db: SQLiteDatabase) {
  const data: Record<string, unknown> = { version: 1, exportedAt: new Date().toISOString() };
  for (const t of TABLES) data[t] = await db.getAllAsync(`SELECT * FROM ${t}`);
  const tmp = new File(exportDir(), 'backup.tmp');
  tmp.create({ overwrite: true });
  await tmp.write(JSON.stringify(data));
  await shareFile(tmp.uri, `MIB-backup-${Date.now()}.json`, 'application/json');
}
