/**
 * User profile reads/writes for UI preferences.
 * Currency / date / amount / time / home period / FY are presentation or
 * period-math only — never rewrite ledger dates, times, or money minor units.
 */

import {
  assertCustomRange,
  DEFAULT_DATE_DISPLAY_FORMAT,
  DEFAULT_FY_START_MONTH,
  DEFAULT_TIME_DISPLAY_FORMAT,
  defaultHomePeriodState,
  isDateDisplayFormat,
  isTimeDisplayFormat,
  parseTimeToHm,
  todayIsoLocal,
  type DateDisplayFormat,
  type HomePeriodState,
  type TimeDisplayFormat,
} from '@/domain/dates';
import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  isAmountDisplayFormat,
  type AmountDisplayFormat,
} from '@/domain/money';
import {
  DEFAULT_CARD_PAYMENT_REMINDER_TIME_HM,
} from '@/domain/creditCardStatus';

import type { AppDatabase } from './db';
import { nowIso } from './ids';
import { invalidatePaintsForProfileDisplayPrefs } from './paintInvalidation';

export type UserProfile = {
  id: string;
  currencySymbol: string;
  currencyCode: string;
  dataMode: string;
  dateDisplayFormat: DateDisplayFormat;
  amountDisplayFormat: AmountDisplayFormat;
  timeDisplayFormat: TimeDisplayFormat;
  fyStartMonth: number;
  homePeriod: HomePeriodState;
  /**
   * When true, Home + Settings → Accounts list accounts under type headers
   * (order from account_types). Default false.
   */
  groupAccountsByType: boolean;
  /** Android daily tray reminder for unsettled last card statements. Default off. */
  cardPaymentReminderEnabled: boolean;
  /** Local reminder fire time (HH:mm 24h). Default 09:00. */
  cardPaymentReminderTimeHm: string;
};

type ProfileRow = {
  id: string;
  currency_symbol: string;
  currency_code: string;
  data_mode: string;
  date_display_format: string | null;
  amount_display_format: string | null;
  time_display_format: string | null;
  fy_start_month: number | null;
  home_period_type: string | null;
  home_period_custom_start: string | null;
  home_period_custom_end: string | null;
  home_period_anchor: string | null;
  /** 0/1; missing on pre-v18 rows until migration. */
  group_accounts_by_type?: number | null;
  card_payment_reminder_enabled?: number | null;
  card_payment_reminder_time?: string | null;
};

function clampMonth(month: number | null | undefined): number {
  const n = Math.trunc(Number(month));
  if (!Number.isFinite(n)) return DEFAULT_FY_START_MONTH;
  return Math.min(12, Math.max(1, n));
}

/**
 * Decode stored home period columns → domain state.
 *
 * Encoding notes (smallest schema change for all_time):
 * - day/week/month/year → type + anchor (anchor falls back to today)
 * - custom with both bounds → custom range
 * - custom with missing bounds → all_time (no date filter)
 */
export function mapHomePeriodFromRow(row: {
  home_period_type: string | null;
  home_period_custom_start: string | null;
  home_period_custom_end: string | null;
  home_period_anchor: string | null;
}): HomePeriodState {
  const type = (row.home_period_type ?? 'month').trim();
  const anchor =
    row.home_period_anchor?.trim() || todayIsoLocal();

  if (type === 'day' || type === 'week' || type === 'month' || type === 'year') {
    return { mode: type, anchorIso: anchor };
  }

  if (type === 'custom') {
    const start = row.home_period_custom_start?.trim() ?? '';
    const end = row.home_period_custom_end?.trim() ?? '';
    if (!start || !end) {
      return { mode: 'all_time' };
    }
    try {
      const range = assertCustomRange(start, end);
      return { mode: 'custom', startIso: range.startIso, endIso: range.endIso };
    } catch {
      return { mode: 'all_time' };
    }
  }

  // Unknown / legacy → first-launch default
  return defaultHomePeriodState();
}

/** Encode domain state for user_profile columns. */
export function encodeHomePeriodForRow(state: HomePeriodState): {
  home_period_type: string;
  home_period_custom_start: string | null;
  home_period_custom_end: string | null;
  home_period_anchor: string | null;
} {
  if (state.mode === 'all_time') {
    // Schema CHECK has no all_time; custom + null bounds = all time.
    return {
      home_period_type: 'custom',
      home_period_custom_start: null,
      home_period_custom_end: null,
      home_period_anchor: null,
    };
  }
  if (state.mode === 'custom') {
    const range = assertCustomRange(state.startIso, state.endIso);
    return {
      home_period_type: 'custom',
      home_period_custom_start: range.startIso,
      home_period_custom_end: range.endIso,
      home_period_anchor: null,
    };
  }
  return {
    home_period_type: state.mode,
    home_period_custom_start: null,
    home_period_custom_end: null,
    home_period_anchor: state.anchorIso,
  };
}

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
    fyStartMonth: clampMonth(row.fy_start_month),
    homePeriod: mapHomePeriodFromRow(row),
    groupAccountsByType: row.group_accounts_by_type === 1,
    cardPaymentReminderEnabled: row.card_payment_reminder_enabled === 1,
    cardPaymentReminderTimeHm: normalizeReminderTimeHm(
      row.card_payment_reminder_time,
    ),
  };
}

function normalizeReminderTimeHm(raw: string | null | undefined): string {
  const parsed = parseTimeToHm(
    raw?.trim() || DEFAULT_CARD_PAYMENT_REMINDER_TIME_HM,
  );
  return parsed ?? DEFAULT_CARD_PAYMENT_REMINDER_TIME_HM;
}

const PROFILE_SELECT = `SELECT id, currency_symbol, currency_code, data_mode,
            date_display_format, amount_display_format, time_display_format,
            fy_start_month, home_period_type, home_period_custom_start,
            home_period_custom_end, home_period_anchor, group_accounts_by_type,
            card_payment_reminder_enabled, card_payment_reminder_time
     FROM user_profile WHERE id = ?`;

export async function getUserProfile(
  db: AppDatabase,
  userId: string,
): Promise<UserProfile | null> {
  const row = await db.getFirstAsync<ProfileRow>(PROFILE_SELECT, userId);
  if (!row) return null;
  return mapProfile(row);
}

async function requireProfileAfterSave(
  db: AppDatabase,
  userId: string,
): Promise<UserProfile> {
  const profile = await getUserProfile(db, userId);
  if (!profile) {
    throw new Error('Profile not found after save.');
  }
  return profile;
}

/** Successful display-pref UPDATE only. Reads must not call this. */
async function commitProfileDisplaySave(
  db: AppDatabase,
  userId: string,
  changes: number,
  failMessage: string,
): Promise<UserProfile> {
  if (changes === 0) {
    throw new Error(failMessage);
  }
  invalidatePaintsForProfileDisplayPrefs(userId);
  return requireProfileAfterSave(db, userId);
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

  return commitProfileDisplaySave(
    db,
    userId,
    result.changes,
    'Could not save date format.',
  );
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

  return commitProfileDisplaySave(
    db,
    userId,
    result.changes,
    'Could not save amount format.',
  );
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

  return commitProfileDisplaySave(
    db,
    userId,
    result.changes,
    'Could not save time format.',
  );
}

/**
 * Currency symbol (and optional ISO code) — display only.
 * Does not rewrite stored money amounts.
 */
export async function updateCurrency(
  db: AppDatabase,
  userId: string,
  input: { symbol: string; code?: string },
): Promise<UserProfile> {
  const symbol = input.symbol.trim();
  if (!symbol) {
    throw new Error('Currency symbol is required.');
  }
  if (symbol.length > 8) {
    throw new Error('Currency symbol is too long.');
  }
  const code = (input.code ?? '').trim().toUpperCase() || 'INR';
  if (code.length > 8) {
    throw new Error('Currency code is too long.');
  }

  const result = await db.runAsync(
    `UPDATE user_profile
     SET currency_symbol = ?, currency_code = ?, updated_at = ?
     WHERE id = ?`,
    symbol,
    code,
    nowIso(),
    userId,
  );

  return commitProfileDisplaySave(
    db,
    userId,
    result.changes,
    'Could not save currency.',
  );
}

/**
 * Financial year start month (1–12). Drives Current financial year windows only.
 */
export async function updateFyStartMonth(
  db: AppDatabase,
  userId: string,
  month: number,
): Promise<UserProfile> {
  const fy = clampMonth(month);

  const result = await db.runAsync(
    `UPDATE user_profile
     SET fy_start_month = ?, updated_at = ?
     WHERE id = ?`,
    fy,
    nowIso(),
    userId,
  );

  return commitProfileDisplaySave(
    db,
    userId,
    result.changes,
    'Could not save financial year start.',
  );
}

/**
 * Remember last Home period mode + window (ticket 08).
 */
export async function updateHomePeriod(
  db: AppDatabase,
  userId: string,
  state: HomePeriodState,
): Promise<UserProfile> {
  const encoded = encodeHomePeriodForRow(state);

  const result = await db.runAsync(
    `UPDATE user_profile
     SET home_period_type = ?,
         home_period_custom_start = ?,
         home_period_custom_end = ?,
         home_period_anchor = ?,
         updated_at = ?
     WHERE id = ?`,
    encoded.home_period_type,
    encoded.home_period_custom_start,
    encoded.home_period_custom_end,
    encoded.home_period_anchor,
    nowIso(),
    userId,
  );

  return commitProfileDisplaySave(
    db,
    userId,
    result.changes,
    'Could not save home period.',
  );
}

/**
 * Group Home + Settings → Accounts under account types (UI preference).
 * Default off. Type order comes from the Account types list.
 */
export async function updateGroupAccountsByType(
  db: AppDatabase,
  userId: string,
  groupAccountsByType: boolean,
): Promise<UserProfile> {
  const result = await db.runAsync(
    `UPDATE user_profile
     SET group_accounts_by_type = ?, updated_at = ?
     WHERE id = ?`,
    groupAccountsByType ? 1 : 0,
    nowIso(),
    userId,
  );

  return commitProfileDisplaySave(
    db,
    userId,
    result.changes,
    'Could not save account grouping preference.',
  );
}

export type CardPaymentReminderPrefs = {
  enabled: boolean;
  timeHm: string;
};

/**
 * Android daily card payment reminder — on/off + local fire time (HH:mm).
 */
export async function updateCardPaymentReminderPrefs(
  db: AppDatabase,
  userId: string,
  prefs: CardPaymentReminderPrefs,
): Promise<UserProfile> {
  const timeHm = parseTimeToHm(prefs.timeHm.trim());
  if (!timeHm) {
    throw new Error('Enter a valid reminder time.');
  }

  const result = await db.runAsync(
    `UPDATE user_profile
     SET card_payment_reminder_enabled = ?,
         card_payment_reminder_time = ?,
         updated_at = ?
     WHERE id = ?`,
    prefs.enabled ? 1 : 0,
    timeHm,
    nowIso(),
    userId,
  );

  return commitProfileDisplaySave(
    db,
    userId,
    result.changes,
    'Could not save card payment reminder.',
  );
}
