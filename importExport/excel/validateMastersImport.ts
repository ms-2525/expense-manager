/**
 * Validate master sheets for create-missing import (PRD §14.6–§14.7).
 * Icon is a separate column; normalized on create (not a hard error if multi-glyph).
 * No database writes.
 */

import {
  nameIdentityKey,
  SYSTEM_CATEGORY_NAME,
  type MasterScope,
  type MasterType,
} from '@/domain/masters';
import { tagNameForStorage, tagNameHasSeparator, TAG_NAME_SEPARATOR_ERROR } from '@/domain/tags';
import {
  phraseConflictMessage,
  phraseUniqueKey,
  validateAlias,
} from '@/features/smsPayeeAliases/domain';
import { normalizeMasterIcon } from '@/storage/local/normalizeMasterIcon';

import { cellToCashbackBp, cellToOptionalString } from './cellValue';
import {
  excelHeaderIndexMap,
  excelHeaderKey,
  missingExcelHeaders,
} from './headers';
import type { ImportRowError } from './types';
import {
  CASHBACK_RATES_HEADERS,
  CATEGORIES_HEADERS,
  MASTER_SHEET_CASHBACK_RATES,
  MASTER_SHEET_CATEGORIES,
  MASTER_SHEET_PAYMENT_MODES,
  MASTER_SHEET_PAYEES,
  MASTER_SHEET_SUBCATEGORIES,
  MASTER_SHEET_TAGS,
  MAX_MASTER_SHEET_ROWS,
  NAMED_ICON_MASTER_HEADERS,
  SUBCATEGORIES_HEADERS,
  TAGS_HEADERS,
  type MasterSheetName,
} from './masterHeaders';

export type RawMasterSheet = {
  sheetName: string;
  headers: string[];
  /** Data rows as column-index → value; Excel row = index + 2 */
  rows: unknown[][];
};

export type MasterCreateCandidate =
  | {
      kind: 'category';
      name: string;
      categoryKind: 'income' | 'expense';
      icon: string | null;
      isInvestment: boolean;
    }
  | {
      kind: 'subcategory';
      name: string;
      categoryKind: 'income' | 'expense';
      categoryName: string;
      icon: string | null;
    }
  | {
      kind: 'payment_mode';
      name: string;
      icon: string | null;
    }
  | {
      kind: 'payee';
      name: string;
      icon: string | null;
      aliases: string[];
    }
  | { kind: 'tag'; name: string }
  | { kind: 'cashback_rate'; percentBp: number };

export type ValidateMastersImportOk = {
  ok: true;
  toCreate: MasterCreateCandidate[];
  counts: {
    categories: number;
    subcategories: number;
    paymentModes: number;
    tags: number;
    payees: number;
    cashbackRates: number;
    skippedExisting: number;
    duplicatesCollapsed: number;
  };
  fileName: string;
};

export type ValidateMastersImportFail = {
  ok: false;
  errors: ImportRowError[];
  errorCount: number;
  fileName: string;
};

export type ValidateMastersImportResult =
  | ValidateMastersImportOk
  | ValidateMastersImportFail;

export type MastersImportContext = {
  scopes: Record<MasterType, MasterScope>;
  /** Existing global identities */
  categoryKeys: Set<string>; // kind|name
  subcategoryKeys: Set<string>; // kind|catName|name
  paymentModeKeys: Set<string>;
  tagKeys: Set<string>;
  payeeKeys: Set<string>;
  /** Global payee names + aliases (unique phrase keys) for alias conflicts. */
  payeePhraseKeys: Set<string>;
  cashbackKeys: Set<number>;
  fileName: string;
};

const MAX_NAME_LENGTH = 40;
const MAX_PAYEE_NAME_LENGTH = 80;

function cellStr(v: unknown): string {
  return cellToOptionalString(v) ?? '';
}

function colIndex(col: Map<string, number>, header: string): number {
  const i = col.get(excelHeaderKey(header));
  if (i == null) {
    throw new Error(`Internal error: missing column “${header}” after header check.`);
  }
  return i;
}

function parseKind(raw: string): 'income' | 'expense' | null {
  const k = raw.trim().toLowerCase();
  if (k === 'income') return 'income';
  if (k === 'expense') return 'expense';
  return null;
}

/** Yes / No / blank; invalid strings → 'invalid'. Blank = No. */
function parseYesNoBlank(raw: string): boolean | 'invalid' {
  const k = raw.trim().toLowerCase();
  if (!k) return false;
  if (k === 'yes' || k === 'y' || k === 'true' || k === '1') return true;
  if (k === 'no' || k === 'n' || k === 'false' || k === '0') return false;
  return 'invalid';
}

function nonEmptyRows(rows: unknown[][]): { excelRow: number; row: unknown[] }[] {
  const out: { excelRow: number; row: unknown[] }[] = [];
  rows.forEach((row, i) => {
    const has = row.some((c) => cellStr(c) !== '');
    if (has) out.push({ excelRow: i + 2, row });
  });
  return out;
}

/**
 * Validate only master sheets present in `sheets`.
 * Transactions sheet and unknown sheets are ignored by the Import masters path.
 */
export function validateMastersImport(
  sheets: readonly RawMasterSheet[],
  ctx: MastersImportContext,
): ValidateMastersImportResult {
  const errors: ImportRowError[] = [];
  const push = (excelRow: number, column: string, message: string) => {
    errors.push({ excelRow, column, message });
  };

  const byName = new Map(
    sheets.map((s) => [s.sheetName.trim() as MasterSheetName, s]),
  );

  if (sheets.length === 0) {
    return {
      ok: false,
      errors: [
        {
          excelRow: 1,
          column: 'Sheet',
          message:
            'No master sheets found. Use a file with Categories, Subcategories, Payment Modes, Tags, Payees, or Cashback Rates.',
        },
      ],
      errorCount: 1,
      fileName: ctx.fileName,
    };
  }

  const pendingCat = new Set<string>(); // kind|name to create
  const pendingSub = new Set<string>();
  const pendingMode = new Set<string>();
  const pendingTag = new Set<string>();
  const pendingPayee = new Set<string>();
  const pendingPayeePhrases = new Set<string>();
  const pendingCb = new Set<number>();

  const toCreate: MasterCreateCandidate[] = [];
  let skippedExisting = 0;
  let duplicatesCollapsed = 0;

  const checkAccountWise = (
    sheetName: string,
    masterType: MasterType,
    dataRowCount: number,
  ) => {
    if (dataRowCount === 0) return;
    if (ctx.scopes[masterType] === 'account_wise') {
      push(
        1,
        sheetName,
        `${sheetName} are Account-wise on this device. Switch to Global in Master scope, or use Full backup. (Sheet has data rows.)`,
      );
    }
  };

  // —— Categories ——
  const catSheet = byName.get(MASTER_SHEET_CATEGORIES);
  if (catSheet) {
    // Investment is optional for older sheets; Name/Kind/Icon required.
    const requiredCatHeaders = ['Name', 'Kind', 'Icon'] as const;
    const miss = missingExcelHeaders(catSheet.headers, requiredCatHeaders);
    if (miss.length) {
      for (const c of miss) {
        push(1, c, `Missing required column “${c}” on Categories.`);
      }
    } else {
      const data = nonEmptyRows(catSheet.rows);
      if (data.length > MAX_MASTER_SHEET_ROWS) {
        push(
          1,
          'Name',
          `Categories has ${data.length} rows. Maximum is ${MAX_MASTER_SHEET_ROWS}.`,
        );
      }
      checkAccountWise(MASTER_SHEET_CATEGORIES, 'category', data.length);
      const col = excelHeaderIndexMap(catSheet.headers);
      const seenInFile = new Set<string>();
      for (const { excelRow, row } of data) {
        const name = cellStr(row[colIndex(col, 'Name')]);
        const kindRaw = cellStr(row[colIndex(col, 'Kind')]);
        const iconRaw = cellStr(row[colIndex(col, 'Icon')]);
        const invIdx = col.get(excelHeaderKey('Investment'));
        const invRaw =
          invIdx != null && invIdx >= 0 ? cellStr(row[invIdx]) : '';
        if (!name) {
          push(excelRow, 'Name', 'Name is required.');
          continue;
        }
        if (name.length > MAX_NAME_LENGTH) {
          push(excelRow, 'Name', 'Name is too long.');
          continue;
        }
        const kind = parseKind(kindRaw);
        if (!kind) {
          push(excelRow, 'Kind', 'Kind must be Income or Expense.');
          continue;
        }
        const invParsed = parseYesNoBlank(invRaw);
        if (invParsed === 'invalid') {
          push(
            excelRow,
            'Investment',
            'Investment must be Yes, No, or blank.',
          );
          continue;
        }
        if (kind === 'income' && invParsed === true) {
          push(
            excelRow,
            'Investment',
            'Investment can only be Yes for Expense categories.',
          );
          continue;
        }
        const isInvestment = kind === 'expense' && invParsed === true;
        const key = `${kind}|${nameIdentityKey(name)}`;
        if (seenInFile.has(key)) {
          duplicatesCollapsed += 1;
          continue;
        }
        seenInFile.add(key);
        if (ctx.categoryKeys.has(key) || pendingCat.has(key)) {
          skippedExisting += 1;
          continue;
        }
        pendingCat.add(key);
        toCreate.push({
          kind: 'category',
          name,
          categoryKind: kind,
          icon: normalizeMasterIcon(iconRaw || null),
          isInvestment,
        });
      }
    }
  }

  // —— Payment modes / Payees / Tags / Cashback (before subcategories) ——
  const simpleIconSheets: {
    sheet: string;
    headers: readonly string[];
    masterType: MasterType;
    existing: Set<string>;
    pending: Set<string>;
    kind: 'payment_mode' | 'payee';
  }[] = [
    {
      sheet: MASTER_SHEET_PAYMENT_MODES,
      headers: NAMED_ICON_MASTER_HEADERS,
      masterType: 'payment_mode',
      existing: ctx.paymentModeKeys,
      pending: pendingMode,
      kind: 'payment_mode',
    },
    {
      sheet: MASTER_SHEET_PAYEES,
      headers: NAMED_ICON_MASTER_HEADERS,
      masterType: 'payee',
      existing: ctx.payeeKeys,
      pending: pendingPayee,
      kind: 'payee',
    },
  ];

  for (const conf of simpleIconSheets) {
    const sh = byName.get(conf.sheet as MasterSheetName);
    if (!sh) continue;
    const miss = missingExcelHeaders(sh.headers, conf.headers);
    if (miss.length) {
      for (const c of miss) {
        push(1, c, `Missing required column “${c}” on ${conf.sheet}.`);
      }
      continue;
    }
    const data = nonEmptyRows(sh.rows);
    if (data.length > MAX_MASTER_SHEET_ROWS) {
      push(
        1,
        'Name',
        `${conf.sheet} has ${data.length} rows. Maximum is ${MAX_MASTER_SHEET_ROWS}.`,
      );
    }
    checkAccountWise(conf.sheet, conf.masterType, data.length);
    const col = excelHeaderIndexMap(sh.headers);
    const seen = new Set<string>();
    const aliasIdx = col.get(excelHeaderKey('Aliases'));
    for (const { excelRow, row } of data) {
      const name = cellStr(row[colIndex(col, 'Name')]);
      const iconRaw = cellStr(row[colIndex(col, 'Icon')]);
      if (!name) {
        push(excelRow, 'Name', 'Name is required.');
        continue;
      }
      const maxNameLen =
        conf.kind === 'payee' ? MAX_PAYEE_NAME_LENGTH : MAX_NAME_LENGTH;
      if (name.length > maxNameLen) {
        push(excelRow, 'Name', 'Name is too long.');
        continue;
      }
      const key = nameIdentityKey(name);
      if (seen.has(key)) {
        duplicatesCollapsed += 1;
        continue;
      }
      seen.add(key);
      if (conf.existing.has(key) || conf.pending.has(key)) {
        skippedExisting += 1;
        continue;
      }
      if (conf.kind === 'payee') {
        if (ctx.payeePhraseKeys.has(key) || pendingPayeePhrases.has(key)) {
          push(excelRow, 'Name', phraseConflictMessage(name));
          continue;
        }
        const rawAliases =
          aliasIdx != null ? cellStr(row[aliasIdx]) : '';
        const aliases: string[] = [];
        let badAlias = false;
        for (const piece of rawAliases.split(',')) {
          const trimmed = piece.trim();
          if (!trimmed) continue;
          const checked = validateAlias(trimmed);
          if (!checked.ok) {
            push(excelRow, 'Aliases', checked.error);
            badAlias = true;
            break;
          }
          const aliasKey = phraseUniqueKey(checked.value);
          if (
            aliases.some(
              (a) => phraseUniqueKey(a) === aliasKey,
            )
          ) {
            continue;
          }
          if (
            aliasKey === key ||
            ctx.payeeKeys.has(aliasKey) ||
            ctx.payeePhraseKeys.has(aliasKey) ||
            pendingPayee.has(aliasKey) ||
            pendingPayeePhrases.has(aliasKey)
          ) {
            push(
              excelRow,
              'Aliases',
              phraseConflictMessage(checked.value),
            );
            badAlias = true;
            break;
          }
          aliases.push(checked.value);
        }
        if (badAlias) continue;
        conf.pending.add(key);
        pendingPayeePhrases.add(key);
        for (const a of aliases) pendingPayeePhrases.add(phraseUniqueKey(a));
        toCreate.push({
          kind: 'payee',
          name,
          icon: normalizeMasterIcon(iconRaw || null),
          aliases,
        });
      } else {
        conf.pending.add(key);
        toCreate.push({
          kind: 'payment_mode',
          name,
          icon: normalizeMasterIcon(iconRaw || null),
        });
      }
    }
  }

  const tagSheet = byName.get(MASTER_SHEET_TAGS);
  if (tagSheet) {
    const miss = missingExcelHeaders(tagSheet.headers, TAGS_HEADERS);
    if (miss.length) {
      for (const c of miss) {
        push(1, c, `Missing required column “${c}” on Tags.`);
      }
    } else {
      const data = nonEmptyRows(tagSheet.rows);
      if (data.length > MAX_MASTER_SHEET_ROWS) {
        push(
          1,
          'Name',
          `Tags has ${data.length} rows. Maximum is ${MAX_MASTER_SHEET_ROWS}.`,
        );
      }
      checkAccountWise(MASTER_SHEET_TAGS, 'tag', data.length);
      const col = excelHeaderIndexMap(tagSheet.headers);
      const seen = new Set<string>();
      for (const { excelRow, row } of data) {
        const name = tagNameForStorage(cellStr(row[colIndex(col, 'Name')]));
        if (!name) {
          push(excelRow, 'Name', 'Name is required.');
          continue;
        }
        if (name.length > MAX_NAME_LENGTH) {
          push(excelRow, 'Name', 'Name is too long.');
          continue;
        }
        const key = nameIdentityKey(name);
        if (seen.has(key)) {
          duplicatesCollapsed += 1;
          continue;
        }
        seen.add(key);
        if (ctx.tagKeys.has(key) || pendingTag.has(key)) {
          skippedExisting += 1;
          continue;
        }
        if (tagNameHasSeparator(name)) {
          push(excelRow, 'Name', TAG_NAME_SEPARATOR_ERROR);
          continue;
        }
        pendingTag.add(key);
        toCreate.push({ kind: 'tag', name });
      }
    }
  }

  const cbSheet = byName.get(MASTER_SHEET_CASHBACK_RATES);
  if (cbSheet) {
    const miss = missingExcelHeaders(cbSheet.headers, CASHBACK_RATES_HEADERS);
    if (miss.length) {
      for (const c of miss) {
        push(1, c, `Missing required column “${c}” on Cashback Rates.`);
      }
    } else {
      const data = nonEmptyRows(cbSheet.rows);
      if (data.length > MAX_MASTER_SHEET_ROWS) {
        push(
          1,
          'Percent',
          `Cashback Rates has ${data.length} rows. Maximum is ${MAX_MASTER_SHEET_ROWS}.`,
        );
      }
      checkAccountWise(MASTER_SHEET_CASHBACK_RATES, 'cashback_rate', data.length);
      const col = excelHeaderIndexMap(cbSheet.headers);
      const seen = new Set<number>();
      for (const { excelRow, row } of data) {
        const rawCell = row[colIndex(col, 'Percent')];
        if (cellStr(rawCell) === '') {
          push(excelRow, 'Percent', 'Percent is required.');
          continue;
        }
        let bp: number | null;
        try {
          bp = cellToCashbackBp(rawCell);
        } catch (e) {
          push(
            excelRow,
            'Percent',
            e instanceof Error ? e.message : 'Invalid percent.',
          );
          continue;
        }
        if (bp == null) {
          push(excelRow, 'Percent', 'Percent is required.');
          continue;
        }
        if (bp <= 0) {
          push(excelRow, 'Percent', 'Cashback % must be greater than 0.');
          continue;
        }
        if (seen.has(bp)) {
          duplicatesCollapsed += 1;
          continue;
        }
        seen.add(bp);
        if (ctx.cashbackKeys.has(bp) || pendingCb.has(bp)) {
          skippedExisting += 1;
          continue;
        }
        pendingCb.add(bp);
        toCreate.push({ kind: 'cashback_rate', percentBp: bp });
      }
    }
  }

  // —— Subcategories (after categories pending) ——
  const subSheet = byName.get(MASTER_SHEET_SUBCATEGORIES);
  if (subSheet) {
    const miss = missingExcelHeaders(subSheet.headers, SUBCATEGORIES_HEADERS);
    if (miss.length) {
      for (const c of miss) {
        push(1, c, `Missing required column “${c}” on Subcategories.`);
      }
    } else {
      const data = nonEmptyRows(subSheet.rows);
      if (data.length > MAX_MASTER_SHEET_ROWS) {
        push(
          1,
          'Name',
          `Subcategories has ${data.length} rows. Maximum is ${MAX_MASTER_SHEET_ROWS}.`,
        );
      }
      checkAccountWise(MASTER_SHEET_SUBCATEGORIES, 'subcategory', data.length);
      const col = excelHeaderIndexMap(subSheet.headers);
      const seen = new Set<string>();
      for (const { excelRow, row } of data) {
        const catKindRaw = cellStr(row[colIndex(col, 'Category Kind')]);
        const catName = cellStr(row[colIndex(col, 'Category')]);
        const name = cellStr(row[colIndex(col, 'Name')]);
        const iconRaw = cellStr(row[colIndex(col, 'Icon')]);
        const catKind = parseKind(catKindRaw);
        if (!catKind) {
          push(
            excelRow,
            'Category Kind',
            'Category Kind must be Income or Expense.',
          );
          continue;
        }
        if (!catName) {
          push(excelRow, 'Category', 'Category is required.');
          continue;
        }
        if (!name) {
          push(excelRow, 'Name', 'Name is required.');
          continue;
        }
        if (name.length > MAX_NAME_LENGTH) {
          push(excelRow, 'Name', 'Name is too long.');
          continue;
        }
        if (
          nameIdentityKey(catName) === nameIdentityKey(SYSTEM_CATEGORY_NAME)
        ) {
          push(excelRow, 'Category', 'Others cannot have subcategories.');
          continue;
        }
        const parentKey = `${catKind}|${nameIdentityKey(catName)}`;
        const parentExists =
          ctx.categoryKeys.has(parentKey) || pendingCat.has(parentKey);
        if (!parentExists) {
          push(
            excelRow,
            'Category',
            `Category “${catName}” (${catKind}) not found. Add it on Categories or create it in the app first.`,
          );
          continue;
        }
        const key = `${parentKey}|${nameIdentityKey(name)}`;
        if (seen.has(key)) {
          duplicatesCollapsed += 1;
          continue;
        }
        seen.add(key);
        if (ctx.subcategoryKeys.has(key) || pendingSub.has(key)) {
          skippedExisting += 1;
          continue;
        }
        pendingSub.add(key);
        toCreate.push({
          kind: 'subcategory',
          name,
          categoryKind: catKind,
          categoryName: catName,
          icon: normalizeMasterIcon(iconRaw || null),
        });
      }
    }
  }

  if (errors.length > 0) {
    return {
      ok: false,
      errors,
      errorCount: errors.length,
      fileName: ctx.fileName,
    };
  }

  if (toCreate.length === 0) {
    return {
      ok: false,
      errors: [
        {
          excelRow: 1,
          column: 'Name',
          message:
            'Nothing to import. Add new master rows, or all names already exist.',
        },
      ],
      errorCount: 1,
      fileName: ctx.fileName,
    };
  }

  const counts = {
    categories: toCreate.filter((c) => c.kind === 'category').length,
    subcategories: toCreate.filter((c) => c.kind === 'subcategory').length,
    paymentModes: toCreate.filter((c) => c.kind === 'payment_mode').length,
    tags: toCreate.filter((c) => c.kind === 'tag').length,
    payees: toCreate.filter((c) => c.kind === 'payee').length,
    cashbackRates: toCreate.filter((c) => c.kind === 'cashback_rate').length,
    skippedExisting,
    duplicatesCollapsed,
  };

  return {
    ok: true,
    toCreate,
    counts,
    fileName: ctx.fileName,
  };
}
