/** Append new entries; never edit a shipped one. PRAGMA user_version records how many have run. */
export const MIGRATIONS: string[] = [
  `
CREATE TABLE notes (
  id TEXT PRIMARY KEY, title TEXT NOT NULL DEFAULT '', body TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, deleted_at INTEGER
);
CREATE INDEX idx_notes_active ON notes(deleted_at, updated_at);
CREATE TABLE tags (id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE COLLATE NOCASE);
CREATE TABLE note_tags (
  note_id TEXT NOT NULL REFERENCES notes(id) ON DELETE CASCADE,
  tag_id INTEGER NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
  PRIMARY KEY (note_id, tag_id)
);
CREATE TABLE note_links (
  source_id TEXT NOT NULL REFERENCES notes(id) ON DELETE CASCADE,
  target_title TEXT NOT NULL COLLATE NOCASE,
  PRIMARY KEY (source_id, target_title)
);
CREATE INDEX idx_links_target ON note_links(target_title);
CREATE TABLE events (
  id TEXT PRIMARY KEY, title TEXT NOT NULL, day TEXT NOT NULL,
  start_at INTEGER, end_at INTEGER,          -- NULL = all day
  note_id TEXT REFERENCES notes(id) ON DELETE SET NULL,
  -- reserved for Google Calendar sync (Phase 3)
  google_calendar_id TEXT, google_event_id TEXT, etag TEXT,
  sync_status TEXT NOT NULL DEFAULT 'local' CHECK (sync_status IN ('local','synced','dirty','deleted')),
  updated_at INTEGER NOT NULL, deleted_at INTEGER,
  UNIQUE (google_calendar_id, google_event_id)
);
CREATE INDEX idx_events_day ON events(day);
CREATE TABLE sync_state (calendar_id TEXT PRIMARY KEY, sync_token TEXT, last_synced_at INTEGER);
CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
`,
  `
ALTER TABLE events ADD COLUMN end_day TEXT;  -- last day of a multi-day event
ALTER TABLE sync_state ADD COLUMN conflicts INTEGER NOT NULL DEFAULT 0;
ALTER TABLE sync_state ADD COLUMN last_error TEXT;
`,
];
