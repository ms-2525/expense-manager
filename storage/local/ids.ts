import * as Crypto from 'expo-crypto';

/** UUID v4 text id (SQLite stores as TEXT; Postgres as uuid). */
export function newId(): string {
  return Crypto.randomUUID();
}

export function nowIso(): string {
  return new Date().toISOString();
}
