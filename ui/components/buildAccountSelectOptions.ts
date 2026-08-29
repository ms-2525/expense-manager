/**
 * Build SelectField options for accounts — Settings list order, optional
 * type section headers when “Group accounts by type” is on.
 * Pure presentation helper (no React / storage).
 */

import {
  groupAccountsByTypeOrder,
  type OrderedAccountType,
} from '@/domain/accounts';
import type { Account } from '@/storage/local';
import type { SelectOption } from '@/ui/components/SelectField';
import { accountOptionLabel } from '@/ui/components/transactionFormOptionLabels';
import { colors, moneyFlow } from '@/ui/theme/tokens';

export type AccountSelectSource = Pick<
  Account,
  'id' | 'name' | 'type' | 'icon' | 'isCreditCard'
> & {
  isArchived?: boolean;
};

/** Same grey as the ledger archived account pill — not a new badge tone. */
const ARCHIVED_ACCOUNT_ROW_ACCENT = {
  solid: colors.textMuted,
  soft: moneyFlow.transfer.soft,
  border: moneyFlow.transfer.border,
} as const;

export type BuildAccountSelectOptionsArgs = {
  accounts: readonly AccountSelectSource[];
  /** Profile preference `groupAccountsByType`. */
  groupByType: boolean;
  /** Account types in Settings sort order (group order when grouped). */
  typeOrder: readonly OrderedAccountType[];
  /** Hide these account ids (e.g. transfer From on the To picker). */
  excludeIds?: readonly string[];
  /**
   * Option `value` — default account id.
   * Analysis uses account **name** as the select value.
   * Named `getValue` (not `valueOf`) so plain-object args do not pick up
   * `Object.prototype.valueOf` via destructuring.
   */
  getValue?: (account: AccountSelectSource) => string;
  /** Option label — default emoji + name. */
  getLabel?: (account: AccountSelectSource) => string;
};

/**
 * Accounts stay in caller order (listAccounts = Settings sort_order).
 * When `groupByType`, options carry `sectionHeader` on every row in a type
 * group so filtering (search / exclude) keeps headers correct.
 */
export function buildAccountSelectOptions({
  accounts,
  groupByType,
  typeOrder,
  excludeIds,
  getValue = (a) => a.id,
  getLabel = (a) => accountOptionLabel(a as Account),
}: BuildAccountSelectOptionsArgs): SelectOption[] {
  const exclude = excludeIds?.length ? new Set(excludeIds) : null;
  const list = exclude
    ? accounts.filter((a) => !exclude.has(a.id))
    : [...accounts];

  if (!groupByType) {
    return list.map((a) => toOption(a, getValue, getLabel, undefined));
  }

  const groups = groupAccountsByTypeOrder(list, typeOrder);
  const options: SelectOption[] = [];
  for (const group of groups) {
    for (const account of group.items) {
      options.push(toOption(account, getValue, getLabel, group.label));
    }
  }
  return options;
}

function toOption(
  account: AccountSelectSource,
  getValue: (a: AccountSelectSource) => string,
  getLabel: (a: AccountSelectSource) => string,
  sectionHeader: string | undefined,
): SelectOption {
  return {
    value: getValue(account),
    label: getLabel(account),
    isCreditCard: account.isCreditCard,
    ...(account.isArchived ? { rowAccent: ARCHIVED_ACCOUNT_ROW_ACCENT } : {}),
    ...(sectionHeader != null ? { sectionHeader } : {}),
  };
}
