/**
 * Full-page card statement drill list (`/cards/statement-transactions`):
 * href builder, param parser, and Paid / Cycle charges line builder.
 */

import type { Href } from 'expo-router';

import type { AnalysisLine } from '@/domain/analysis';
import {
  statementChargesForCategory,
  statementChargesForSubcategory,
} from '@/domain/creditCardStatus';
import { summarizeLedgerLines } from '@/domain/money';
import type { AccountLedgerLine } from '@/storage/local';
import type { AnalysisSheetLineGroup } from '@/ui/analysis/analysisSheetPaging';

import {
  accountLedgerLineToAnalysisLine,
  type StatementAnalysisAccount,
} from './accountLedgerLineToAnalysisLine';

export type CardStatementDrillKind = 'all' | 'paid' | 'category' | 'sub';

export type CardStatementDrillSpec = {
  kind: CardStatementDrillKind;
  categoryId?: string;
  subcategoryId?: string;
  title: string;
  titleIcon: string | null;
};

export type ParsedCardStatementDrill = {
  accountId: string;
  closeIso: string;
  kind: CardStatementDrillKind;
  categoryId: string | null;
  subcategoryId: string | null;
  title: string;
  titleIcon: string | null;
};

type RawParams = Record<string, string | string[] | undefined>;

const KINDS: readonly CardStatementDrillKind[] = [
  'all',
  'paid',
  'category',
  'sub',
];

function one(raw: RawParams, key: string): string | undefined {
  const value = raw[key];
  return Array.isArray(value) ? value[0] : value;
}

function optString(raw: RawParams, key: string): string | null {
  const value = one(raw, key);
  return value != null && value.length > 0 ? value : null;
}

function defaultTitle(kind: CardStatementDrillKind): string {
  if (kind === 'all') return 'All transactions';
  if (kind === 'paid') return 'Paid';
  if (kind === 'category') return 'Category';
  return 'Subcategory';
}

export function cardStatementDrillHref(
  accountId: string,
  closeIso: string,
  spec: CardStatementDrillSpec,
): Href {
  return {
    pathname: '/cards/statement-transactions',
    params: {
      accountId,
      closeIso,
      kind: spec.kind,
      ...(spec.categoryId != null ? { categoryId: spec.categoryId } : {}),
      ...(spec.subcategoryId != null
        ? { subcategoryId: spec.subcategoryId }
        : {}),
      title: spec.title,
      ...(spec.titleIcon != null ? { titleIcon: spec.titleIcon } : {}),
    },
  } as unknown as Href;
}

/** Null = malformed params (show not-found state). */
export function parseCardStatementDrillParams(
  raw: RawParams,
): ParsedCardStatementDrill | null {
  const accountId = optString(raw, 'accountId');
  const closeIso = optString(raw, 'closeIso');
  const kindRaw = one(raw, 'kind');
  if (
    accountId == null ||
    closeIso == null ||
    kindRaw == null ||
    !KINDS.includes(kindRaw as CardStatementDrillKind)
  ) {
    return null;
  }
  const kind = kindRaw as CardStatementDrillKind;
  const categoryId = optString(raw, 'categoryId');
  const subcategoryId = optString(raw, 'subcategoryId');
  if (kind === 'category' && categoryId == null) return null;
  if (kind === 'sub' && (categoryId == null || subcategoryId == null)) {
    return null;
  }
  return {
    accountId,
    closeIso,
    kind,
    categoryId,
    subcategoryId,
    title: optString(raw, 'title') ?? defaultTitle(kind),
    titleIcon: optString(raw, 'titleIcon'),
  };
}

export function buildCardStatementDrillList(args: {
  kind: CardStatementDrillKind;
  categoryId: string | null;
  subcategoryId: string | null;
  charges: readonly AccountLedgerLine[];
  paid: readonly AccountLedgerLine[];
  account: StatementAnalysisAccount;
}): {
  transactions: AnalysisLine[];
  lineGroups: AnalysisSheetLineGroup<AnalysisLine>[] | undefined;
} {
  const { kind, categoryId, subcategoryId, charges, paid, account } = args;
  const toAnalysis = (lines: readonly AccountLedgerLine[]): AnalysisLine[] =>
    lines.map((line) => accountLedgerLineToAnalysisLine(line, account));

  if (kind === 'all') {
    return {
      transactions: toAnalysis([...paid, ...charges]),
      lineGroups: [
        {
          key: 'paid',
          title: 'Paid',
          transactions: toAnalysis(paid),
          totalMinor: summarizeLedgerLines(paid as AccountLedgerLine[]).netMinor,
        },
        {
          key: 'charges',
          title: 'Cycle charges',
          transactions: toAnalysis(charges),
          totalMinor: summarizeLedgerLines(charges as AccountLedgerLine[])
            .netMinor,
        },
      ],
    };
  }
  if (kind === 'paid') {
    return { transactions: toAnalysis(paid), lineGroups: undefined };
  }
  if (kind === 'category') {
    return {
      transactions: toAnalysis(
        statementChargesForCategory(charges as AccountLedgerLine[], categoryId!),
      ),
      lineGroups: undefined,
    };
  }
  return {
    transactions: toAnalysis(
      statementChargesForSubcategory(
        charges as AccountLedgerLine[],
        categoryId!,
        subcategoryId!,
      ),
    ),
    lineGroups: undefined,
  };
}
