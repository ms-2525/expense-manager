/**
 * User profile reads/writes for UI preferences.
 * Currency / date / amount / time formats are presentation only —
 * never rewrite ledger dates, times, or money minor units.
 */

import {
  DEFAULT_DATE_DISPLAY_FORMAT,
  DEFAULT_TIME_DISPLAY_FORMAT,
  isDateDisplayFormat,
  isTimeDisplayFormat,
  type DateDisplayFormat,
  type TimeDisplayFormat,
} from '@/domain/dates';
import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  isAmountDisplayFormat,
  type AmountDisplayFormat,
} from '@/domain/money';

import type { AppDatabase } from './db';
import { nowIso } from './ids';

export type UserProfile = {
  id: string;
  currencySymbol: string;
  currencyCode: string;
  dataMode: string;
  dateDisplayFormat: DateDisplayFormat;
  amountDisplayFormat: AmountDisplayFormat;
  timeDisplayFormat: TimeDisplayFormat;
};

type ProfileRow = {
  id: string;
  currency_symbol: string;
  currency_code: string;
  data_mode: string;
  date_display_format: string | null;
  amount_display_format: string | null;
  time_display_format: string | null;
};

function mapProfile(row: ProfileRow): UserProfile {
  const rawDate = row.date_display_format ?? DEFAULT_DATE_DISPLAY_FORMAT;
  const dateDisplayFormat = isDateDisplayFormat(rawDate)
    ? rawDate
    : DEFAULT_DATE_DISPLAY_FORMAT;

  const rawAmt = row.amount_display_format ?? DEFAULT_AMOUNT_DISPLAY_FORMAT;
  const amountDisplayFormat = isAmountDisplayFormat(rawAmt)
    ? rawAmt
    : DEFAULT_AMOUNT_DISPLAY_FORMAT;

  const rawTime = row.time_display_format ?? DEFAULT_TIME_DISPLAY_FORMAT;
  const timeDisplayFormat = isTimeDisplayFormat(rawTime)
    ? rawTime
    : DEFAULT_TIME_DISPLAY_FORMAT;

  return {
    id: row.id,
    currencySymbol: row.currency_symbol || '₹',
    currencyCode: row.currency_code || 'INR',
    dataMode: row.data_mode,
    dateDisplayFormat,
    amountDisplayFormat,
    timeDisplayFormat,
  };
}

export async function getUserProfile(
  db: AppDatabase,
  userId: string,
): Promise<UserProfile | null> {
  const row = await db.getFirstAsync<ProfileRow>(
    `SELECT id, currency_symbol, currency_code, data_mode,
            date_display_format, amount_display_format, time_display_format
     FROM user_profile WHERE id = ?`,
    userId,
  );
  if (!row) return null;
  return mapProfile(row);
}

export async function updateDateDisplayFormat(
  db: AppDatabase,
  userId: string,
  format: DateDisplayFormat,
): Promise<UserProfile> {
  if (!isDateDisplayFormat(format)) {
    throw new Error('Unsupported date format.');
  }

  const result = await db.runAsync(
    `UPDATE user_profile
     SET date_display_format = ?, updated_at = ?
     WHERE id = ?`,
    format,
    nowIso(),
    userId,
  );

  if (result.changes === 0) {
    throw new Error('Could not save date format.');
  }

  const profile = await getUserProfile(db, userId);
  if (!profile) {
    throw new Error('Profile not found after save.');
  }
  return profile;
}

export async function updateAmountDisplayFormat(
  db: AppDatabase,
  userId: string,
  format: AmountDisplayFormat,
): Promise<UserProfile> {
  if (!isAmountDisplayFormat(format)) {
    throw new Error('Unsupported amount format.');
  }

  const result = await db.runAsync(
    `UPDATE user_profile
     SET amount_display_format = ?, updated_at = ?
     WHERE id = ?`,
    format,
    nowIso(),
    userId,
  );

  if (result.changes === 0) {
    throw new Error('Could not save amount format.');
  }

  const profile = await getUserProfile(db, userId);
  if (!profile) {
    throw new Error('Profile not found after save.');
  }
  return profile;
}

export async function updateTimeDisplayFormat(
  db: AppDatabase,
  userId: string,
  format: TimeDisplayFormat,
): Promise<UserProfile> {
  if (!isTimeDisplayFormat(format)) {
    throw new Error('Unsupported time format.');
  }

  const result = await db.runAsync(
    `UPDATE user_profile
     SET time_display_format = ?, updated_at = ?
     WHERE id = ?`,
    format,
    nowIso(),
    userId,
  );

  if (result.changes === 0) {
    throw new Error('Could not save time format.');
  }

  const profile = await getUserProfile(db, userId);
  if (!profile) {
    throw new Error('Profile not found after save.');
  }
  return profile;
}
