import {
  DEFAULT_DATE_DISPLAY_FORMAT,
  DEFAULT_FY_START_MONTH,
  DEFAULT_TIME_DISPLAY_FORMAT,
  type DateDisplayFormat,
  type TimeDisplayFormat,
} from '@/domain/dates';
import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  type AmountDisplayFormat,
} from '@/domain/money';
import {
  MASTER_SCOPE_SWITCH_TYPES,
  type MasterScope,
  type MasterType,
} from '@/domain/masters';
import {
  countMasterRows,
  countRecurringTemplates,
  getMasterScopeMap,
  listAccounts,
  listAccountTypes,
  openAppDatabase,
} from '@/storage/local';
import { getUserProfile } from '@/storage/local/profile';
import { fyStartMonthLabel } from '@/ui/presentation';

export type SettingsScreenSnapshot = {
  dateFormat: DateDisplayFormat;
  timeFormat: TimeDisplayFormat;
  amountFormat: AmountDisplayFormat;
  currencySummary: string;
  fySummary: string;
  typeSummary: string;
  accountSummary: string;
  categorySummary: string;
  modeSummary: string;
  tagSummary: string;
  payeeSummary: string;
  cashbackSummary: string;
  scopeSummary: string;
  recurringSummary: string;
  masterScopes: Record<MasterType, MasterScope> | null;
};

function countLabel(n: number, singular: string, plural: string): string {
  return n === 1 ? `1 ${singular}` : `${n} ${plural}`;
}

function scopedMasterValue(
  scope: MasterScope | undefined,
  count: number,
  singular: string,
  plural: string,
): string {
  if (scope === 'account_wise') return '';
  return countLabel(count, singular, plural);
}

/** Placeholder scopes so Global/Account-wise pills reserve space before fetch. */
function defaultMasterScopes(): Record<MasterType, MasterScope> {
  return {
    category: 'global',
    subcategory: 'global',
    payment_mode: 'global',
    tag: 'global',
    payee: 'global',
    cashback_rate: 'global',
  };
}

export function defaultSettingsScreenSnapshot(): SettingsScreenSnapshot {
  return {
    dateFormat: DEFAULT_DATE_DISPLAY_FORMAT,
    timeFormat: DEFAULT_TIME_DISPLAY_FORMAT,
    amountFormat: DEFAULT_AMOUNT_DISPLAY_FORMAT,
    currencySummary: '₹ · INR',
    fySummary: fyStartMonthLabel(DEFAULT_FY_START_MONTH),
    typeSummary: '—',
    accountSummary: '—',
    categorySummary: '—',
    modeSummary: '—',
    tagSummary: '—',
    payeeSummary: '—',
    cashbackSummary: '—',
    scopeSummary: '—',
    recurringSummary: '—',
    // Avoid a post-load layout jump when scope pills first appear.
    masterScopes: defaultMasterScopes(),
  };
}

let memoryCache: SettingsScreenSnapshot | null = null;

export function readSettingsScreenCache(): SettingsScreenSnapshot | null {
  return memoryCache;
}

export function writeSettingsScreenCache(snapshot: SettingsScreenSnapshot): void {
  memoryCache = snapshot;
}

/** Test / logout helper — clears the in-memory Settings paint cache. */
export function clearSettingsScreenCache(): void {
  memoryCache = null;
}

/**
 * Warm the Settings snapshot so the first tab visit does not paint format
 * defaults while SQLite profile is still loading.
 *
 * No-ops when a snapshot is already cached. Safe to call from tabs shell.
 */
export async function warmSettingsScreenCache(userId: string): Promise<void> {
  if (memoryCache != null) return;
  try {
    const next = await fetchSettingsScreenSnapshot(userId);
    // Another caller may have written a fresher snapshot while we fetched.
    if (memoryCache == null) {
      memoryCache = next;
    }
  } catch {
    // Leave cache empty — Settings will load on focus.
  }
}

export async function fetchSettingsScreenSnapshot(
  userId: string,
): Promise<SettingsScreenSnapshot> {
  const db = await openAppDatabase();
  const [profile, types, accounts, scopes, recurringActive] = await Promise.all([
    getUserProfile(db, userId),
    listAccountTypes(db, userId),
    listAccounts(db, userId),
    getMasterScopeMap(db, userId),
    countRecurringTemplates(db, userId, { activeOnly: true }),
  ]);

  const countIfGlobal = (type: MasterType) =>
    scopes[type] === 'account_wise'
      ? Promise.resolve(0)
      : countMasterRows(db, userId, type);

  const [categoryCount, modeCount, tagCount, payeeCount, cashbackCount] =
    await Promise.all([
      countIfGlobal('category'),
      countIfGlobal('payment_mode'),
      countIfGlobal('tag'),
      countIfGlobal('payee'),
      countIfGlobal('cashback_rate'),
    ]);

  const allAccountWise = MASTER_SCOPE_SWITCH_TYPES.filter(
    (t) => scopes[t] === 'account_wise',
  ).length;

  const base = defaultSettingsScreenSnapshot();

  return {
    ...base,
    dateFormat: profile?.dateDisplayFormat ?? base.dateFormat,
    timeFormat: profile?.timeDisplayFormat ?? base.timeFormat,
    amountFormat: profile?.amountDisplayFormat ?? base.amountFormat,
    currencySummary: profile
      ? `${profile.currencySymbol} · ${profile.currencyCode}`
      : base.currencySummary,
    fySummary: profile
      ? fyStartMonthLabel(profile.fyStartMonth)
      : base.fySummary,
    masterScopes: scopes,
    typeSummary: countLabel(types.length, 'type', 'types'),
    accountSummary: countLabel(accounts.length, 'account', 'accounts'),
    categorySummary: scopedMasterValue(
      scopes.category,
      categoryCount,
      'category',
      'categories',
    ),
    modeSummary: scopedMasterValue(
      scopes.payment_mode,
      modeCount,
      'mode',
      'modes',
    ),
    tagSummary: scopedMasterValue(scopes.tag, tagCount, 'tag', 'tags'),
    payeeSummary: scopedMasterValue(
      scopes.payee,
      payeeCount,
      'payee',
      'payees',
    ),
    cashbackSummary: scopedMasterValue(
      scopes.cashback_rate,
      cashbackCount,
      'rate',
      'rates',
    ),
    scopeSummary:
      allAccountWise === 0
        ? 'All Global'
        : allAccountWise === MASTER_SCOPE_SWITCH_TYPES.length
          ? 'All Account-wise'
          : `${allAccountWise} Account-wise`,
    recurringSummary: countLabel(
      recurringActive,
      'active template',
      'active templates',
    ),
  };
}
