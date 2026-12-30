/**
 * Two-way sync between the SQLite cache and one Google calendar. No React or native imports,
 * so it runs in tests against a real SQLite database.
 */
import type { SQLiteDatabase } from 'expo-sqlite';
import { newId } from '../../db/database';
import { addDays, fromDate, isoDay, parseIsoDay } from '../../lib/calendar/dates';

export type ApiResponse = { status: number; body: any };
export type Api = (method: 'GET' | 'POST' | 'PATCH' | 'DELETE', path: string, body?: unknown, etag?: string) => Promise<ApiResponse>;

type Row = {
  id: string; title: string; day: string; end_day: string | null; start_at: number | null; end_at: number | null;
  google_event_id: string | null; etag: string | null; sync_status: 'local' | 'synced' | 'dirty' | 'deleted'; updated_at: number;
};
type GTime = { date?: string | null; dateTime?: string | null };
export type GEvent = { id: string; etag?: string; status?: string; summary?: string; start?: GTime; end?: GTime };

const ok = (r: ApiResponse) => r.status >= 200 && r.status < 300;
const gone = (r: ApiResponse) => r.status === 404 || r.status === 410;
/** The request itself was refused (bad data, read-only event). Retrying will not help. */
const refused = (r: ApiResponse) => (r.status === 400 || r.status === 403) && !/limit|quota/i.test(JSON.stringify(r.body ?? ''));
const fail = (r: ApiResponse) => new Error(`Google Calendar error ${r.status}: ${r.body?.error?.message ?? 'request failed'}`);

/** Google ids allow only 0-9 and a-v, so the local id is hex encoded. */
export const googleIdFor = (localId: string) => [...localId].map((c) => c.charCodeAt(0).toString(16)).join('');

export function toGoogle(r: Row) {
  if (r.start_at === null || r.end_at === null) {
    const end = isoDay(addDays(parseIsoDay(r.end_day ?? r.day), 1)); // Google's end date is exclusive
    return { summary: r.title, start: { date: r.day, dateTime: null }, end: { date: end, dateTime: null } };
  }
  return {
    summary: r.title,
    start: { dateTime: new Date(r.start_at).toISOString(), date: null },
    end: { dateTime: new Date(r.end_at).toISOString(), date: null },
  };
}

export function fromGoogle(g: GEvent) {
  const title = g.summary || '(No title)';
  if (g.start?.date) {
    const endDay = g.end?.date ? isoDay(addDays(parseIsoDay(g.end.date), -1)) : g.start.date;
    return { title, day: g.start.date, end_day: endDay > g.start.date ? endDay : null, start_at: null, end_at: null };
  }
  if (!g.start?.dateTime) return null;
  const start = Date.parse(g.start.dateTime);
  const end = g.end?.dateTime ? Date.parse(g.end.dateTime) : start;
  const day = isoDay(fromDate(new Date(start)));
  const endDay = isoDay(fromDate(new Date(Math.max(start, end - 1))));
  return { title, day, end_day: endDay > day ? endDay : null, start_at: start, end_at: end };
}

async function applyRemote(db: SQLiteDatabase, cal: string, g: GEvent) {
  const f = fromGoogle(g);
  if (!f) return;
  await db.runAsync(
    `INSERT INTO events (id, title, day, end_day, start_at, end_at, google_calendar_id, google_event_id, etag, sync_status, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'synced', ?)
     ON CONFLICT (google_calendar_id, google_event_id) DO UPDATE SET
       title = excluded.title, day = excluded.day, end_day = excluded.end_day, start_at = excluded.start_at,
       end_at = excluded.end_at, etag = excluded.etag, sync_status = 'synced', deleted_at = NULL, updated_at = excluded.updated_at`,
    newId(), f.title, f.day, f.end_day, f.start_at, f.end_at, cal, g.id, g.etag ?? null, Date.now(),
  );
}

/** Keeps the phone's version of an event as a new local event, which the next push uploads. */
async function keepPhoneCopy(db: SQLiteDatabase, r: Row) {
  await db.runAsync(
    'INSERT INTO events (id, title, day, end_day, start_at, end_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    newId(), `${r.title} (phone copy)`, r.day, r.end_day, r.start_at, r.end_at, Date.now(),
  );
}

/** Replaces a changed local row with whatever Google has now. */
async function takeRemote(db: SQLiteDatabase, api: Api, cal: string, path: string, r: Row) {
  const res = await api('GET', `${path}/${r.google_event_id}`);
  if (!ok(res) && !gone(res)) throw fail(res);
  if (gone(res) || res.body.status === 'cancelled') {
    await db.runAsync('DELETE FROM events WHERE id = ?', r.id);
  } else {
    await applyRemote(db, cal, res.body);
  }
}

async function push(db: SQLiteDatabase, api: Api, cal: string, path: string) {
  let conflicts = 0;
  const rows = await db.getAllAsync<Row>(
    "SELECT * FROM events WHERE sync_status != 'synced' AND (google_calendar_id IS NULL OR google_calendar_id = ?)", cal,
  );
  for (const r of rows) {
    if (r.sync_status === 'local') {
      const id = googleIdFor(r.id);
      let res = await api('POST', path, { id, ...toGoogle(r) });
      if (res.status === 409) res = await api('PATCH', `${path}/${id}`, toGoogle(r)); // an earlier reply was lost
      if (refused(res)) continue; // stays on the phone only
      if (!ok(res)) throw fail(res);
      const linked = await db.runAsync(
        `UPDATE events SET google_calendar_id = ?, google_event_id = ?, etag = ?,
           sync_status = CASE WHEN updated_at = ? THEN 'synced' ELSE 'dirty' END WHERE id = ?`,
        cal, id, res.body.etag ?? null, r.updated_at, r.id,
      );
      if (linked.changes === 0) await api('DELETE', `${path}/${id}`); // deleted on the phone while uploading
      continue;
    }

    const url = `${path}/${r.google_event_id}`;
    const etag = r.etag ?? undefined;
    if (r.sync_status === 'deleted') {
      const res = await api('DELETE', url, undefined, etag);
      if (ok(res) || gone(res)) await db.runAsync('DELETE FROM events WHERE id = ?', r.id);
      else if (res.status === 412 || refused(res)) { conflicts++; await takeRemote(db, api, cal, path, r); }
      else throw fail(res);
      continue;
    }

    const res = await api('PATCH', url, toGoogle(r), etag);
    if (ok(res)) {
      await db.runAsync(
        "UPDATE events SET etag = ?, sync_status = CASE WHEN updated_at = ? THEN 'synced' ELSE sync_status END WHERE id = ?",
        res.body.etag ?? null, r.updated_at, r.id,
      );
    } else if (res.status === 412 || gone(res) || refused(res)) {
      conflicts++;
      await keepPhoneCopy(db, r);
      await takeRemote(db, api, cal, path, r);
    } else throw fail(res);
  }
  return conflicts;
}

async function fetchChanges(api: Api, path: string, syncToken: string | null) {
  const items: GEvent[] = [];
  let pageToken = '';
  for (let page = 0; page < 200; page++) {
    const q = new URLSearchParams({ singleEvents: 'true', maxResults: '2500' });
    if (syncToken) q.set('syncToken', syncToken);
    else q.set('timeMin', new Date(Date.now() - 365 * 86400000).toISOString());
    if (pageToken) q.set('pageToken', pageToken);
    const res = await api('GET', `${path}?${q}`);
    if (res.status === 410 && syncToken) return null; // token expired
    if (!ok(res)) throw fail(res);
    items.push(...(res.body.items ?? []));
    if (!res.body.nextPageToken) return { items, nextSyncToken: res.body.nextSyncToken as string };
    pageToken = res.body.nextPageToken;
  }
  throw new Error('Too many events to sync.');
}

async function pull(db: SQLiteDatabase, api: Api, cal: string, path: string) {
  const state = await db.getFirstAsync<{ sync_token: string | null }>('SELECT sync_token FROM sync_state WHERE calendar_id = ?', cal);
  let full = !state?.sync_token;
  let changes = await fetchChanges(api, path, state?.sync_token ?? null);
  if (!changes) {
    full = true;
    changes = (await fetchChanges(api, path, null))!;
  }
  const { items, nextSyncToken } = changes;
  let conflicts = 0;

  await db.withTransactionAsync(async () => {
    if (full) {
      // Drop cached events that Google no longer returns. Unpushed edits are left alone.
      const keep = new Set(items.filter((g) => g.status !== 'cancelled').map((g) => g.id));
      const cached = await db.getAllAsync<{ id: string; google_event_id: string }>(
        "SELECT id, google_event_id FROM events WHERE google_calendar_id = ? AND sync_status = 'synced'", cal,
      );
      for (const c of cached) if (!keep.has(c.google_event_id)) await db.runAsync('DELETE FROM events WHERE id = ?', c.id);
    }
    for (const g of items) {
      const local = await db.getFirstAsync<Row>('SELECT * FROM events WHERE google_calendar_id = ? AND google_event_id = ?', cal, g.id);
      const pending = local && local.sync_status !== 'synced';
      if (g.status === 'cancelled') {
        if (local?.sync_status === 'dirty') { conflicts++; await keepPhoneCopy(db, local); }
        if (local) await db.runAsync('DELETE FROM events WHERE id = ?', local.id);
      } else if (!pending) {
        await applyRemote(db, cal, g);
      } // pending rows are settled by the next push, where the etag exposes a conflict
    }
    await db.runAsync(
      `INSERT INTO sync_state (calendar_id, sync_token, last_synced_at) VALUES (?, ?, ?)
       ON CONFLICT (calendar_id) DO UPDATE SET sync_token = excluded.sync_token, last_synced_at = excluded.last_synced_at`,
      cal, nextSyncToken, Date.now(),
    );
  });
  return conflicts;
}

export async function syncCalendar(db: SQLiteDatabase, api: Api, cal = 'primary') {
  const path = `/calendars/${encodeURIComponent(cal)}/events`;
  const conflicts = (await push(db, api, cal, path)) + (await pull(db, api, cal, path));
  if (conflicts) await db.runAsync('UPDATE sync_state SET conflicts = conflicts + ? WHERE calendar_id = ?', conflicts, cal);
  return { conflicts };
}
