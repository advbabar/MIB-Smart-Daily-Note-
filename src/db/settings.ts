import type { SQLiteDatabase } from 'expo-sqlite';
import { clampOffset } from '../lib/calendar/hijri';
import type { PrayerConfig } from '../lib/prayer';

export type Settings = PrayerConfig & { hijriOffset: number; aiConsent: boolean; googleEmail: string };
export const DEFAULTS: Settings = { lat: 23.8103, lng: 90.4125, method: 'Karachi', hanafi: true, bufferMin: 20, hijriOffset: 0, aiConsent: false, googleEmail: '' };

export async function loadSettings(db: SQLiteDatabase): Promise<Settings> {
  const rows = await db.getAllAsync<{ key: string; value: string }>('SELECT key, value FROM settings');
  const stored = Object.fromEntries(rows.map((r) => [r.key, JSON.parse(r.value)]));
  const s = { ...DEFAULTS, ...stored } as Settings;
  return { ...s, hijriOffset: clampOffset(s.hijriOffset) };
}

export const saveSetting = <K extends keyof Settings>(db: SQLiteDatabase, key: K, value: Settings[K]) =>
  db.runAsync('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', key, JSON.stringify(value));
