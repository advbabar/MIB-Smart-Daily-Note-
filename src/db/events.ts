import type { SQLiteDatabase } from 'expo-sqlite';
import { isoDay, parseIsoDay, toDate, YMD } from '../lib/calendar/dates';
import { newId } from './database';

export type CalEvent = {
  id: string; title: string; day: string; end_day: string | null;
  start_at: number | null; end_at: number | null; note_id: string | null;
};

export async function addEvent(db: SQLiteDatabase, e: { title: string; day: YMD; hour: number | null; minute?: number; durationMin?: number; noteId?: string }) {
  const start = e.hour === null ? null : toDate(e.day, e.hour, e.minute ?? 0).getTime();
  await db.runAsync(
    'INSERT INTO events (id, title, day, start_at, end_at, note_id, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    newId(), e.title, isoDay(e.day), start, start === null ? null : start + (e.durationMin ?? 60) * 60000, e.noteId ?? null, Date.now(),
  );
}

/** A single-day event can change time (keeping its length). A multi-day event changes title only. */
export async function updateEvent(db: SQLiteDatabase, e: CalEvent, title: string, time: { hour: number; minute: number } | null) {
  const multiDay = !!e.end_day && e.end_day !== e.day;
  let { start_at, end_at } = e;
  if (!multiDay) {
    const length = e.start_at && e.end_at ? e.end_at - e.start_at : 3600000;
    start_at = time ? toDate(parseIsoDay(e.day), time.hour, time.minute).getTime() : null;
    end_at = start_at === null ? null : start_at + length;
  }
  await db.runAsync(
    `UPDATE events SET title = ?, start_at = ?, end_at = ?, updated_at = MAX(updated_at + 1, ?),
       sync_status = CASE WHEN google_event_id IS NULL THEN 'local' ELSE 'dirty' END WHERE id = ?`,
    title, start_at, end_at, Date.now(), e.id,
  );
}

export const eventsBetween = (db: SQLiteDatabase, from: string, to: string) =>
  db.getAllAsync<CalEvent>(
    'SELECT * FROM events WHERE deleted_at IS NULL AND day <= ? AND COALESCE(end_day, day) >= ? ORDER BY day, start_at', to, from,
  );

export const coversDay = (e: CalEvent, day: string) => e.day <= day && (e.end_day ?? e.day) >= day;

/** Events known to Google are kept as tombstones until the deletion has been pushed. */
export async function deleteEvent(db: SQLiteDatabase, id: string) {
  await db.runAsync('DELETE FROM events WHERE id = ? AND google_event_id IS NULL', id);
  await db.runAsync(
    "UPDATE events SET deleted_at = ?, sync_status = 'deleted', updated_at = MAX(updated_at + 1, ?) WHERE id = ?",
    Date.now(), Date.now(), id,
  );
}
