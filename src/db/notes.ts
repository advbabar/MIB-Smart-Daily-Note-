import type { SQLiteDatabase } from 'expo-sqlite';
import { extractRefs } from '../lib/text/markdown';
import { newId } from './database';

export type Note = { id: string; title: string; body: string; created_at: number; updated_at: number; deleted_at: number | null };

export async function createNote(db: SQLiteDatabase, title = '', body = '') {
  const id = newId();
  const now = Date.now();
  await db.runAsync('INSERT INTO notes (id, title, body, created_at, updated_at) VALUES (?, ?, ?, ?, ?)', id, '', '', now, now);
  if (title || body) await saveNote(db, id, title, body);
  return id;
}

export async function saveNote(db: SQLiteDatabase, id: string, title: string, body: string) {
  const { tags, links } = extractRefs(body);
  await db.withTransactionAsync(async () => {
    await db.runAsync('UPDATE notes SET title = ?, body = ?, updated_at = ? WHERE id = ?', title, body, Date.now(), id);
    await db.runAsync('DELETE FROM note_tags WHERE note_id = ?', id);
    await db.runAsync('DELETE FROM note_links WHERE source_id = ?', id);
    for (const tag of tags) {
      await db.runAsync('INSERT OR IGNORE INTO tags (name) VALUES (?)', tag);
      await db.runAsync('INSERT OR IGNORE INTO note_tags (note_id, tag_id) SELECT ?, id FROM tags WHERE name = ?', id, tag);
    }
    for (const link of links) await db.runAsync('INSERT OR IGNORE INTO note_links (source_id, target_title) VALUES (?, ?)', id, link);
    await db.runAsync('DELETE FROM tags WHERE id NOT IN (SELECT tag_id FROM note_tags)');
  });
}

export const getNote = (db: SQLiteDatabase, id: string) => db.getFirstAsync<Note>('SELECT * FROM notes WHERE id = ?', id);

export function listNotes(db: SQLiteDatabase, { search = '', tag = '', trashed = false } = {}) {
  const like = `%${search.replace(/[\\%_]/g, '\\$&')}%`;
  return db.getAllAsync<Note>(
    `SELECT * FROM notes n WHERE deleted_at IS ${trashed ? 'NOT NULL' : 'NULL'}
       AND (title LIKE ? ESCAPE '\\' OR body LIKE ? ESCAPE '\\')
       AND (? = '' OR EXISTS (SELECT 1 FROM note_tags nt JOIN tags t ON t.id = nt.tag_id WHERE nt.note_id = n.id AND t.name = ?))
     ORDER BY updated_at DESC`,
    like, like, tag, tag,
  );
}

export const listTags = (db: SQLiteDatabase) =>
  db.getAllAsync<{ name: string }>(
    'SELECT DISTINCT t.name FROM tags t JOIN note_tags nt ON nt.tag_id = t.id JOIN notes n ON n.id = nt.note_id WHERE n.deleted_at IS NULL ORDER BY t.name',
  );

export const backlinks = (db: SQLiteDatabase, title: string) =>
  db.getAllAsync<Note>(
    'SELECT n.* FROM note_links l JOIN notes n ON n.id = l.source_id WHERE l.target_title = ? AND n.deleted_at IS NULL',
    title.trim(),
  );

export const findByTitle = (db: SQLiteDatabase, title: string) =>
  db.getFirstAsync<Note>('SELECT * FROM notes WHERE title = ? COLLATE NOCASE AND deleted_at IS NULL', title);

export const trashNote = (db: SQLiteDatabase, id: string) => db.runAsync('UPDATE notes SET deleted_at = ? WHERE id = ?', Date.now(), id);
export const restoreNote = (db: SQLiteDatabase, id: string) => db.runAsync('UPDATE notes SET deleted_at = NULL WHERE id = ?', id);
export const purgeNote = (db: SQLiteDatabase, id: string) => db.runAsync('DELETE FROM notes WHERE id = ?', id);
