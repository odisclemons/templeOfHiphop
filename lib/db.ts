import * as SQLite from 'expo-sqlite';
import { Media, MediaType, Song } from './types';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

function conn(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync('raplyrics.db');
  }
  return dbPromise;
}

export async function initDb(): Promise<void> {
  const db = await conn();
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS songs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL DEFAULT '',
      lyrics TEXT NOT NULL DEFAULT '',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS media (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      song_id INTEGER NOT NULL,
      type TEXT NOT NULL,
      source TEXT NOT NULL,
      label TEXT NOT NULL DEFAULT '',
      loop_start_ms INTEGER,
      loop_end_ms INTEGER,
      is_active INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS idx_media_song ON media(song_id);
  `);
}

/* ---------------- songs ---------------- */

export async function listSongs(): Promise<Song[]> {
  const db = await conn();
  return db.getAllAsync<Song>('SELECT * FROM songs ORDER BY updated_at DESC');
}

export async function getSong(id: number): Promise<Song | null> {
  const db = await conn();
  return (await db.getFirstAsync<Song>('SELECT * FROM songs WHERE id = ?', id)) ?? null;
}

export async function createSong(title = 'Untitled'): Promise<number> {
  const db = await conn();
  const now = Date.now();
  const res = await db.runAsync(
    'INSERT INTO songs (title, lyrics, created_at, updated_at) VALUES (?, ?, ?, ?)',
    title,
    '',
    now,
    now,
  );
  return res.lastInsertRowId;
}

export async function updateSong(
  id: number,
  fields: { title?: string; lyrics?: string },
): Promise<void> {
  const db = await conn();
  const sets: string[] = [];
  const args: (string | number)[] = [];
  if (fields.title !== undefined) {
    sets.push('title = ?');
    args.push(fields.title);
  }
  if (fields.lyrics !== undefined) {
    sets.push('lyrics = ?');
    args.push(fields.lyrics);
  }
  if (sets.length === 0) return;
  sets.push('updated_at = ?');
  args.push(Date.now());
  args.push(id);
  await db.runAsync(`UPDATE songs SET ${sets.join(', ')} WHERE id = ?`, ...args);
}

export async function deleteSong(id: number): Promise<void> {
  const db = await conn();
  await db.runAsync('DELETE FROM media WHERE song_id = ?', id);
  await db.runAsync('DELETE FROM songs WHERE id = ?', id);
}

/* ---------------- media ---------------- */

export async function listMedia(songId: number): Promise<Media[]> {
  const db = await conn();
  return db.getAllAsync<Media>(
    'SELECT * FROM media WHERE song_id = ? ORDER BY id ASC',
    songId,
  );
}

export async function getActiveMedia(songId: number): Promise<Media | null> {
  const db = await conn();
  return (
    (await db.getFirstAsync<Media>(
      'SELECT * FROM media WHERE song_id = ? ORDER BY is_active DESC, id ASC LIMIT 1',
      songId,
    )) ?? null
  );
}

export async function addMedia(
  songId: number,
  type: MediaType,
  source: string,
  label: string,
): Promise<number> {
  const db = await conn();
  // The first beat attached to a song becomes the active one automatically.
  const row = await db.getFirstAsync<{ n: number }>(
    'SELECT COUNT(*) AS n FROM media WHERE song_id = ?',
    songId,
  );
  const isActive = (row?.n ?? 0) === 0 ? 1 : 0;
  const res = await db.runAsync(
    'INSERT INTO media (song_id, type, source, label, is_active) VALUES (?, ?, ?, ?, ?)',
    songId,
    type,
    source,
    label,
    isActive,
  );
  return res.lastInsertRowId;
}

export async function setActiveMedia(songId: number, mediaId: number): Promise<void> {
  const db = await conn();
  await db.runAsync('UPDATE media SET is_active = 0 WHERE song_id = ?', songId);
  await db.runAsync('UPDATE media SET is_active = 1 WHERE id = ?', mediaId);
}

export async function updateMediaLoop(
  id: number,
  startMs: number | null,
  endMs: number | null,
): Promise<void> {
  const db = await conn();
  await db.runAsync(
    'UPDATE media SET loop_start_ms = ?, loop_end_ms = ? WHERE id = ?',
    startMs,
    endMs,
    id,
  );
}

export async function deleteMedia(id: number): Promise<void> {
  const db = await conn();
  // If we removed the active beat, promote the next remaining one for that song.
  const m = await db.getFirstAsync<Media>('SELECT * FROM media WHERE id = ?', id);
  await db.runAsync('DELETE FROM media WHERE id = ?', id);
  if (m && m.is_active) {
    const next = await db.getFirstAsync<Media>(
      'SELECT * FROM media WHERE song_id = ? ORDER BY id ASC LIMIT 1',
      m.song_id,
    );
    if (next) await db.runAsync('UPDATE media SET is_active = 1 WHERE id = ?', next.id);
  }
}
