import { DatabaseSync } from 'node:sqlite';
import { beforeEach, describe, expect, it } from 'vitest';
import { migrate } from '../src/db/database';
import { addEvent, CalEvent, deleteEvent, eventsBetween, updateEvent } from '../src/db/events';
import { Api, fromGoogle, GEvent, googleIdFor, syncCalendar, toGoogle } from '../src/services/google/syncEngine';

/** expo-sqlite's async surface over Node's SQLite, so the real SQL and migrations run. */
function memoryDb() {
  const raw = new DatabaseSync(':memory:');
  return {
    execAsync: async (sql: string) => { raw.exec(sql); },
    runAsync: async (sql: string, ...p: any[]) => ({ changes: Number(raw.prepare(sql).run(...p).changes) }),
    getAllAsync: async (sql: string, ...p: any[]) => raw.prepare(sql).all(...p),
    getFirstAsync: async (sql: string, ...p: any[]) => raw.prepare(sql).get(...p) ?? null,
    withTransactionAsync: async (job: () => Promise<void>) => {
      raw.exec('BEGIN');
      try { await job(); raw.exec('COMMIT'); } catch (e) { raw.exec('ROLLBACK'); throw e; }
    },
  } as any;
}

function fakeGoogle() {
  let version = 0;
  const store = new Map<string, GEvent>();
  const changed = new Map<string, number>();
  const server = { store, expired: false, put(e: GEvent) { store.set(e.id, { ...e, etag: `"${++version}"` }); changed.set(e.id, version); return store.get(e.id)!; } };
  const api: Api = async (method, path, body: any, etag) => {
    const [route, query] = path.split('?');
    const id = route.split('/events/')[1];
    if (method === 'GET' && !id) {
      const token = new URLSearchParams(query).get('syncToken');
      if (token && server.expired) { server.expired = false; return { status: 410, body: null }; }
      const items = [...store.values()].filter((e) => (token ? changed.get(e.id)! > Number(token) : e.status !== 'cancelled'));
      return { status: 200, body: { items, nextSyncToken: String(version) } };
    }
    if (method === 'POST') {
      if (store.has(body.id)) return { status: 409, body: null };
      return { status: 200, body: server.put(body) };
    }
    const current = store.get(id);
    if (!current) return { status: 404, body: null };
    if (etag && etag !== current.etag) return { status: 412, body: null };
    if (method === 'GET') return { status: 200, body: current };
    if (method === 'DELETE') { server.put({ ...current, status: 'cancelled' }); return { status: 204, body: null }; }
    return { status: 200, body: server.put({ ...current, ...body }) };
  };
  return { server, api };
}

const day = { y: 2027, m: 1, d: 5 };
const timed = (id: string, title: string): GEvent => ({
  id, summary: title, start: { dateTime: '2027-01-05T10:00:00+06:00' }, end: { dateTime: '2027-01-05T11:00:00+06:00' },
});

let db: any;
let google: ReturnType<typeof fakeGoogle>;
const list = () => eventsBetween(db, '2000-01-01', '2100-01-01');
const titles = async () => (await list()).map((e) => e.title).sort();
const run = () => syncCalendar(db, google.api);
const local = async (title: string) => (await list()).find((e) => e.title === title) as CalEvent;

beforeEach(async () => { db = memoryDb(); await migrate(db); google = fakeGoogle(); });

describe('mapping', () => {
  it('uses exclusive end dates for all-day events', () => {
    const f = fromGoogle({ id: 'a', summary: 'Trip', start: { date: '2027-01-05' }, end: { date: '2027-01-08' } })!;
    expect([f.day, f.end_day]).toEqual(['2027-01-05', '2027-01-07']);
    expect(toGoogle(f as any).end.date).toBe('2027-01-08');
  });
  it('makes ids Google accepts', () => expect(googleIdFor('mabc-9xyz')).toMatch(/^[0-9a-v]{5,}$/));
});

describe('sync', () => {
  it('pushes local events, pulls remote ones, and is stable when repeated', async () => {
    await addEvent(db, { title: 'Hearing', day, hour: 10 });
    google.server.put(timed('remote1', 'Lunch'));
    await run(); await run();
    expect(await titles()).toEqual(['Hearing', 'Lunch']);
    expect(google.server.store.size).toBe(2);
  });
  it('sends edits and deletions, and applies remote deletions', async () => {
    google.server.put(timed('a0001', 'A'));
    google.server.put(timed('b0001', 'B'));
    google.server.put(timed('c0001', 'C'));
    await run();
    await updateEvent(db, await local('A'), 'A2', { hour: 12, minute: 0 });
    await deleteEvent(db, (await local('B')).id);
    google.server.put({ ...google.server.store.get('c0001')!, status: 'cancelled' });
    await run();
    expect(await titles()).toEqual(['A2']);
    expect(google.server.store.get('a0001')!.summary).toBe('A2');
    expect(google.server.store.get('b0001')!.status).toBe('cancelled');
  });
  it('keeps both versions when both sides edited', async () => {
    google.server.put(timed('a0001', 'A'));
    await run();
    await updateEvent(db, await local('A'), 'Phone', { hour: 12, minute: 0 });
    google.server.put({ ...google.server.store.get('a0001')!, summary: 'Web' });
    expect((await run()).conflicts).toBe(1);
    await run();
    expect(await titles()).toEqual(['Phone (phone copy)', 'Web']);
    expect(google.server.store.size).toBe(2);
  });
  it('rebuilds the cache after 410 without losing local data', async () => {
    google.server.put(timed('a0001', 'A'));
    google.server.put(timed('b0001', 'B'));
    await run();
    google.server.store.delete('b0001'); // vanishes without a tombstone
    google.server.expired = true;
    await run();
    expect(await titles()).toEqual(['A']);
  });
  it('does not duplicate when the reply to an insert was lost', async () => {
    await addEvent(db, { title: 'Once', day, hour: 9 });
    const flaky: Api = async (m, p, b, e) => { const r = await google.api(m, p, b, e); if (m === 'POST') throw new Error('network'); return r; };
    await expect(syncCalendar(db, flaky)).rejects.toThrow('network');
    await run();
    expect(await titles()).toEqual(['Once']);
    expect(google.server.store.size).toBe(1);
  });
});
