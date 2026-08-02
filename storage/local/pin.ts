/**
 * App PIN persistence (ticket 12A).
 * Stores salted SHA-256 via expo-crypto — never plaintext.
 *
 * Wire format: `v1$<saltHex>$<digestHex>`
 */

import * as Crypto from 'expo-crypto';

import { isFourDigitPin } from '@/domain/pin';

import type { AppDatabase } from './dbWrite';
import { nowIso } from './ids';
import { runDbWrite } from './dbWrite';

const PIN_PREFIX = 'v1';

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function digestPin(pin: string, saltHex: string): Promise<string> {
  return Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `${saltHex}:${pin}`,
  );
}

/** Hash a validated 4-digit PIN for storage. */
export async function hashAppPin(pin: string): Promise<string> {
  if (!isFourDigitPin(pin)) {
    throw new Error('PIN must be exactly 4 digits.');
  }
  const salt = await Crypto.getRandomBytesAsync(16);
  const saltHex = bytesToHex(salt);
  const digest = await digestPin(pin, saltHex);
  return `${PIN_PREFIX}$${saltHex}$${digest}`;
}

/** Constant-time-ish compare of two hex/digest strings. */
function digestsEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function verifyAppPinHash(
  pin: string,
  stored: string | null | undefined,
): Promise<boolean> {
  if (!stored || !isFourDigitPin(pin)) return false;
  const parts = stored.split('$');
  if (parts.length !== 3 || parts[0] !== PIN_PREFIX) return false;
  const [, saltHex, expected] = parts;
  if (!saltHex || !expected) return false;
  const actual = await digestPin(pin, saltHex);
  return digestsEqual(actual, expected);
}

export async function getPinHash(
  db: AppDatabase,
  userId: string,
): Promise<string | null> {
  const row = await db.getFirstAsync<{ pin_hash: string | null }>(
    `SELECT pin_hash FROM user_profile WHERE id = ?`,
    userId,
  );
  const hash = row?.pin_hash?.trim() || null;
  return hash || null;
}

export async function isAppPinEnabled(
  db: AppDatabase,
  userId: string,
): Promise<boolean> {
  const hash = await getPinHash(db, userId);
  return hash != null;
}

export async function setAppPin(
  db: AppDatabase,
  userId: string,
  pin: string,
): Promise<void> {
  const pinHash = await hashAppPin(pin);
  const updatedAt = nowIso();
  await runDbWrite(async () => {
    await db.runAsync(
      `UPDATE user_profile SET pin_hash = ?, updated_at = ? WHERE id = ?`,
      pinHash,
      updatedAt,
      userId,
    );
  });
}

export async function clearAppPin(
  db: AppDatabase,
  userId: string,
): Promise<void> {
  const updatedAt = nowIso();
  await runDbWrite(async () => {
    await db.runAsync(
      `UPDATE user_profile SET pin_hash = NULL, updated_at = ? WHERE id = ?`,
      updatedAt,
      userId,
    );
  });
}

export async function verifyAppPin(
  db: AppDatabase,
  userId: string,
  pin: string,
): Promise<boolean> {
  const stored = await getPinHash(db, userId);
  return verifyAppPinHash(pin, stored);
}
