/**
 * validateImport — pure-enough seam (ticket 09).
 * Headers, row cap, Zod/domain rules, master existence, freemium.
 * No database writes.
 */

import { z } from 'zod';

import { EXCEL_ARCHIVED_ACCOUNT_MESSAGE } from '@/domain/accounts';
import {
  assertCategoryKindForTransactionType,
  collectTransactionInputRuleIssues,
  globalListAccountPresentation,
  globalListSignedAmountMinor,
  isTransactionType,
  type TransactionType,
} from '@/domain/transactions';
import { DateFormatError } from '@/domain/dates';

import {
  cellToCashbackBp,
  cellToMinorAmount,
  cellToOptionalString,
  cellToRequiredString,
  parseLinkedTransactionDisplayIds,
  parseTagNames,
  unwrapCellValue,
} from './cellValue';
import { freemiumBlocksImport } from './freemium';
import {
  DISPLAY_ID_PATTERN,
  IMPORT_HEADERS,
  MAX_IMPORT_DATA_ROWS,
  excelHeaderIndexMap,
  excelHeaderKey,
  missingExcelHeaders,
} from './headers';
import {
  findAccountByName,
  findCategoryByName,
  findMasterByName,
  findSubcategoryByName,
  ownerAccountForRow,
  scopeFor,
} from './masterResolve';
import { parseImportDateCell } from './parseImportDate';
import { parseImportTimeCell } from './parseImportTime';
import type {
  ImportMasterContext,
  ImportRowError,
  ImportTypeCounts,
  ValidateImportResult,
  ValidatedImportRow,
} from './types';
import { emptyTypeCounts } from './exportCounts';

export type RawImportSheet = {
  /** Header strings in column order (row 1). */
  headers: string[];
  /** Data rows including blanks so excelRow = array index + 2. */
  rows: unknown[][];
  fileName: string;
};

const typeSchema = z.string().transform((s, ctx) => {
  const normalized = s.trim().toLowerCase();
  if (!isTransactionType(normalized)) {
    ctx.addIssue({
      code: 'custom',
      message: 'Type must be Income, Expense, or Transfer.',
    });
    return z.NEVER;
  }
  return normalized as TransactionType;
});

function pushError(
  errors: ImportRowError[],
  excelRow: number,
  column: string,
  message: string,
): void {
  errors.push({ excelRow, column, message });
}



/**
 * Validate an already-parsed Transactions sheet against masters + freemium.
 * Prefer this from unit tests (no ExcelJS). Production path uses parse + this.
 */
export function validateImport(
  sheet: RawImportSheet,
  context: ImportMasterContext,
): ValidateImportResult {
  const { fileName } = sheet;
  const errors: ImportRowError[] = [];

  const hasAnyHeader = sheet.headers.some((h) => h.trim().length > 0);
  if (!hasAnyHeader) {
    return {
      ok: false,
      errors: [
        {
          excelRow: 1,
          column: 'Date',
          message:
            'Transactions sheet not found. Use the official template.',
        },
      ],
      errorCount: 1,
      rowCount: 0,
      fileName,
    };
  }

  const missing = missingExcelHeaders(sheet.headers, IMPORT_HEADERS);
  if (missing.length > 0) {
    return {
      ok: false,
      errors: missing.map((column) => ({
        excelRow: 1,
        column,
        message: `Missing required column “${column}”. Use the official template.`,
      })),
      errorCount: missing.length,
      rowCount: 0,
      fileName,
    };
  }

  const isEmptyRow = (row: unknown[]): boolean =>
    !row.some((cell) => {
      const v = unwrapCellValue(cell);
      return v != null && String(v).trim() !== '';
    });

  const dataRowIndexes: number[] = [];
  sheet.rows.forEach((row, index) => {
    if (!isEmptyRow(row)) dataRowIndexes.push(index);
  });

  if (dataRowIndexes.length === 0) {
    return {
      ok: false,
      errors: [
        {
          excelRow: 2,
          column: 'Date',
          message: 'No data rows found. Add at least one transaction row.',
        },
      ],
      errorCount: 1,
      rowCount: 0,
      fileName,
    };
  }

  if (dataRowIndexes.length > MAX_IMPORT_DATA_ROWS) {
    return {
      ok: false,
      errors: [
        {
          excelRow: 1,
          column: 'Date',
          message: `File has ${dataRowIndexes.length} data rows. Maximum is ${MAX_IMPORT_DATA_ROWS}.`,
        },
      ],
      errorCount: 1,
      rowCount: dataRowIndexes.length,
      fileName,
    };
  }

  if (freemiumBlocksImport(dataRowIndexes.length, context.freemiumRemaining)) {
    const remaining = context.freemiumRemaining ?? 0;
    return {
      ok: false,
      errors: [
        {
          excelRow: 1,
          column: 'Date',
          message: `Import needs ${dataRowIndexes.length} free creates but only ${remaining} remain. Entire import blocked.`,
        },
      ],
      errorCount: 1,
      rowCount: dataRowIndexes.length,
      fileName,
    };
  }

  const col = excelHeaderIndexMap(sheet.headers);
  const get = (row: unknown[], header: string): unknown => {
    const i = col.get(excelHeaderKey(header));
    if (i == null) return null;
    return row[i] ?? null;
  };

  const fileDisplayIds = new Set<string>();
  for (const rowIndex of dataRowIndexes) {
    const rawRow = sheet.rows[rowIndex]!;
    const rawId = cellToOptionalString(get(rawRow, 'Transaction Id'));
    if (rawId && DISPLAY_ID_PATTERN.test(rawId)) {
      fileDisplayIds.add(rawId.toUpperCase());
    }
  }

  const validated: ValidatedImportRow[] = [];
  const counts: ImportTypeCounts = emptyTypeCounts();
  let minDate: string | null = null;
  let maxDate: string | null = null;

  dataRowIndexes.forEach((rowIndex) => {
    const rawRow = sheet.rows[rowIndex]!;
    const excelRow = rowIndex + 2; // header is row 1
    const rowErrorsBefore = errors.length;

    let transactionDate = '';
    try {
      transactionDate = parseImportDateCell(get(rawRow, 'Date'));
    } catch (e) {
      pushError(
        errors,
        excelRow,
        'Date',
        e instanceof DateFormatError || e instanceof Error
          ? e.message
          : 'Invalid date.',
      );
    }

    let transactionTime: string | null = null;
    try {
      transactionTime = parseImportTimeCell(get(rawRow, 'Time'));
    } catch (e) {
      pushError(
        errors,
        excelRow,
        'Time',
        e instanceof DateFormatError || e instanceof Error
          ? e.message
          : 'Invalid time.',
      );
    }

    let type: TransactionType | null = null;
    try {
      const typeRaw = cellToRequiredString(get(rawRow, 'Type'), 'Type');
      type = typeSchema.parse(typeRaw);
    } catch (e) {
      const msg =
        e instanceof z.ZodError
          ? (e.issues[0]?.message ?? 'Invalid type.')
          : e instanceof Error
            ? e.message
            : 'Invalid type.';
      pushError(errors, excelRow, 'Type', msg);
    }

    let incomeAmountMinor = 0;
    let expenseAmountMinor = 0;
    let transferAmountMinor = 0;
    try {
      incomeAmountMinor = cellToMinorAmount(
        get(rawRow, 'Income Amount'),
        'Income Amount',
      );
    } catch (e) {
      pushError(
        errors,
        excelRow,
        'Income Amount',
        e instanceof Error ? e.message : 'Invalid amount.',
      );
    }
    try {
      expenseAmountMinor = cellToMinorAmount(
        get(rawRow, 'Expense Amount'),
        'Expense Amount',
      );
    } catch (e) {
      pushError(
        errors,
        excelRow,
        'Expense Amount',
        e instanceof Error ? e.message : 'Invalid amount.',
      );
    }
    try {
      transferAmountMinor = cellToMinorAmount(
        get(rawRow, 'Transfer Amount'),
        'Transfer Amount',
      );
    } catch (e) {
      pushError(
        errors,
        excelRow,
        'Transfer Amount',
        e instanceof Error ? e.message : 'Invalid amount.',
      );
    }

    if (type == null || !transactionDate) {
      return; // already recorded errors
    }

    const outflowName = cellToOptionalString(get(rawRow, 'Outflow Account'));
    const inflowName = cellToOptionalString(get(rawRow, 'Inflow Account'));
    const categoryName = cellToOptionalString(get(rawRow, 'Category'));
    const subcategoryName = cellToOptionalString(get(rawRow, 'Subcategory'));
    const paymentModeName = cellToOptionalString(get(rawRow, 'Payment Mode'));
    const payeeName = cellToOptionalString(get(rawRow, 'Payee Payer'));
    const remarks = cellToOptionalString(get(rawRow, 'Remarks'));
    if (remarks && remarks.length > 2000) {
      pushError(
        errors,
        excelRow,
        'Remarks',
        'Remarks must be 2000 characters or fewer.',
      );
    }
    const tagNames = parseTagNames(cellToOptionalString(get(rawRow, 'Tags')));
    const linkedRaw = cellToOptionalString(get(rawRow, 'Linked Transaction Id'));

    let cashbackPercentBp: number | null = null;
    try {
      cashbackPercentBp = cellToCashbackBp(get(rawRow, 'Cashback Percent'));
    } catch (e) {
      pushError(
        errors,
        excelRow,
        'Cashback Percent',
        e instanceof Error ? e.message : 'Invalid cashback percent.',
      );
    }
    if (type === 'transfer') {
      cashbackPercentBp = null;
    }

    let outflowAccountId: string | null = null;
    let inflowAccountId: string | null = null;
    let outflowMeta: (typeof context.accounts)[0] | null = null;
    let inflowMeta: (typeof context.accounts)[0] | null = null;

    if (outflowName) {
      outflowMeta = findAccountByName(context.accounts, outflowName);
      if (!outflowMeta) {
        pushError(
          errors,
          excelRow,
          'Outflow Account',
          `“${outflowName}” does not match any account. Masters are not created on import.`,
        );
      } else if (outflowMeta.isArchived) {
        pushError(
          errors,
          excelRow,
          'Outflow Account',
          EXCEL_ARCHIVED_ACCOUNT_MESSAGE,
        );
      } else {
        outflowAccountId = outflowMeta.id;
      }
    }
    if (inflowName) {
      inflowMeta = findAccountByName(context.accounts, inflowName);
      if (!inflowMeta) {
        pushError(
          errors,
          excelRow,
          'Inflow Account',
          `“${inflowName}” does not match any account. Masters are not created on import.`,
        );
      } else if (inflowMeta.isArchived) {
        pushError(
          errors,
          excelRow,
          'Inflow Account',
          EXCEL_ARCHIVED_ACCOUNT_MESSAGE,
        );
      } else {
        inflowAccountId = inflowMeta.id;
      }
    }

    // Domain amount / account / category presence rules
    for (const message of collectTransactionInputRuleIssues({
      type,
      incomeAmountMinor,
      expenseAmountMinor,
      transferAmountMinor,
      outflowAccountId,
      inflowAccountId,
      categoryId: categoryName ? 'pending' : null,
      subcategoryId: subcategoryName ? 'pending' : null,
    })) {
      // Map generic messages to columns where possible
      let column = 'Type';
      if (message.toLowerCase().includes('income amount')) column = 'Income Amount';
      else if (message.toLowerCase().includes('expense amount'))
        column = 'Expense Amount';
      else if (message.toLowerCase().includes('transfer amount'))
        column = 'Transfer Amount';
      else if (
        message.toLowerCase().includes('outflow') ||
        message.toLowerCase().includes('from')
      )
        column = 'Outflow Account';
      else if (
        message.toLowerCase().includes('inflow') ||
        message.toLowerCase().includes('to account') ||
        message === 'Account is required for income.'
      )
        column = type === 'income' ? 'Inflow Account' : 'Outflow Account';
      else if (message.toLowerCase().includes('category')) column = 'Category';
      else if (message.toLowerCase().includes('account is required for expense'))
        column = 'Outflow Account';
      else if (message.toLowerCase().includes('both from and to'))
        column = 'Outflow Account';

      // Skip category-required noise until we resolve category name below
      if (
        message === 'Category is required for income.' ||
        message === 'Category is required for expense.'
      ) {
        if (!categoryName) {
          pushError(errors, excelRow, 'Category', message);
        }
        continue;
      }
      if (message === 'Transfer cannot have a category.') {
        if (categoryName || subcategoryName) {
          pushError(errors, excelRow, 'Category', message);
        }
        continue;
      }
      pushError(errors, excelRow, column, message);
    }

    const ownerAccountId = ownerAccountForRow(
      type,
      outflowAccountId,
      inflowAccountId,
    );

    let categoryId: string | null = null;
    let categoryMeta: (typeof context.categories)[0] | null = null;
    let subcategoryId: string | null = null;
    let subcategoryMeta: (typeof context.subcategories)[0] | null = null;

    if (type !== 'transfer') {
      if (categoryName) {
        const kind = type === 'income' ? 'income' : 'expense';
        categoryMeta = findCategoryByName(
          context.categories,
          scopeFor(context.scopes, 'category'),
          ownerAccountId,
          categoryName,
          kind,
        );
        if (!categoryMeta) {
          pushError(
            errors,
            excelRow,
            'Category',
            `“${categoryName}” does not match any ${kind} category. Masters are not created on import.`,
          );
        } else {
          categoryId = categoryMeta.id;
          try {
            assertCategoryKindForTransactionType(type, categoryMeta.kind);
          } catch (e) {
            pushError(
              errors,
              excelRow,
              'Category',
              e instanceof Error ? e.message : 'Category kind mismatch.',
            );
          }
        }
      }

      if (subcategoryName) {
        if (!categoryId) {
          pushError(
            errors,
            excelRow,
            'Subcategory',
            'Subcategory requires a valid category on the same row.',
          );
        } else {
          subcategoryMeta = findSubcategoryByName(
            context.subcategories,
            scopeFor(context.scopes, 'subcategory'),
            ownerAccountId,
            subcategoryName,
            categoryId,
          );
          if (!subcategoryMeta) {
            pushError(
              errors,
              excelRow,
              'Subcategory',
              `“${subcategoryName}” is not under category “${categoryName ?? ''}”. Subcategory must belong to the row’s category.`,
            );
          } else {
            subcategoryId = subcategoryMeta.id;
          }
        }
      }
    } else if (categoryName || subcategoryName) {
      pushError(
        errors,
        excelRow,
        'Category',
        'Transfer cannot have a category.',
      );
    }

    let paymentModeId: string | null = null;
    let paymentModeResolved: string | null = null;
    if (paymentModeName) {
      const mode = findMasterByName(
        context.paymentModes,
        scopeFor(context.scopes, 'payment_mode'),
        ownerAccountId,
        paymentModeName,
      );
      if (!mode) {
        pushError(
          errors,
          excelRow,
          'Payment Mode',
          `“${paymentModeName}” does not match any payment mode.`,
        );
      } else {
        paymentModeId = mode.id;
        paymentModeResolved = mode.name;
      }
    }

    let payeeId: string | null = null;
    let payeeResolved: string | null = null;
    if (payeeName) {
      const payee = findMasterByName(
        context.payees,
        scopeFor(context.scopes, 'payee'),
        ownerAccountId,
        payeeName,
      );
      if (!payee) {
        pushError(
          errors,
          excelRow,
          'Payee Payer',
          `“${payeeName}” does not match any payee.`,
        );
      } else {
        payeeId = payee.id;
        payeeResolved = payee.name;
      }
    }

    const tagIds: string[] = [];
    const resolvedTagNames: string[] = [];
    for (const tagName of tagNames) {
      const tag = findMasterByName(
        context.tags,
        scopeFor(context.scopes, 'tag'),
        ownerAccountId,
        tagName,
      );
      if (!tag) {
        pushError(
          errors,
          excelRow,
          'Tags',
          `“${tagName}” does not match any tag.`,
        );
      } else if (!tagIds.includes(tag.id)) {
        tagIds.push(tag.id);
        resolvedTagNames.push(tag.name);
      }
    }

    let linkedTransactionId: string | null = null;
    let linkedFileDisplayId: string | null = null;
    const fileDisplayIdRaw = cellToOptionalString(get(rawRow, 'Transaction Id'));
    const fileDisplayId =
      fileDisplayIdRaw && DISPLAY_ID_PATTERN.test(fileDisplayIdRaw)
        ? fileDisplayIdRaw.toUpperCase()
        : null;
    const parsedLinked = parseLinkedTransactionDisplayIds(linkedRaw);
    if (!parsedLinked.ok) {
      pushError(
        errors,
        excelRow,
        'Linked Transaction Id',
        `“${parsedLinked.invalidToken}” must look like T-000001.`,
      );
    } else if (parsedLinked.ids.length === 1) {
      const linkedDisplayId = parsedLinked.ids[0]!;
      // Prefer a Transaction Id in this sheet so export → import on the same
      // device links the new pair, not the old live T-id.
      if (fileDisplayIds.has(linkedDisplayId.toUpperCase())) {
        linkedFileDisplayId = linkedDisplayId.toUpperCase();
      } else {
        const uuid = context.displayIdToUuid.get(linkedDisplayId.toUpperCase())
          ?? context.displayIdToUuid.get(linkedDisplayId);
        let found: string | undefined = uuid;
        if (!found) {
          for (const [k, v] of context.displayIdToUuid) {
            if (k.toUpperCase() === linkedDisplayId.toUpperCase()) {
              found = v;
              break;
            }
          }
        }
        if (found) {
          linkedTransactionId = found;
        } else {
          pushError(
            errors,
            excelRow,
            'Linked Transaction Id',
            `“${linkedDisplayId}” does not match an existing transaction or a Transaction Id in this file.`,
          );
        }
      }
    } else if (parsedLinked.ids.length > 1) {
      // Parent export rows list child T-ids (reverse links). Storage is child→parent only.
      linkedTransactionId = null;
    }

    if (errors.length > rowErrorsBefore) {
      return;
    }

    const accounts = globalListAccountPresentation(
      type,
      outflowAccountId,
      inflowAccountId,
      outflowMeta,
      inflowMeta,
    );

    validated.push({
      fileRowIndex: rowIndex,
      excelRow,
      transactionDate,
      transactionTime,
      type,
      incomeAmountMinor,
      expenseAmountMinor,
      transferAmountMinor,
      outflowAccountId,
      inflowAccountId,
      categoryId: type === 'transfer' ? null : categoryId,
      subcategoryId: type === 'transfer' ? null : subcategoryId,
      paymentModeId,
      payeeId,
      tagIds,
      remarks,
      cashbackPercentBp,
      linkedTransactionId,
      fileDisplayId,
      linkedFileDisplayId,
      outflowAccountName: outflowMeta?.name ?? null,
      inflowAccountName: inflowMeta?.name ?? null,
      categoryName: categoryMeta?.name ?? null,
      subcategoryName: subcategoryMeta?.name ?? null,
      categoryIcon: categoryMeta?.icon ?? null,
      subcategoryIcon: subcategoryMeta?.icon ?? null,
      paymentModeName: paymentModeResolved,
      payeeName: payeeResolved,
      tagNames: resolvedTagNames,
      accountLabel:
        type === 'transfer'
          ? (accounts.outflowAccountName ?? accounts.accountLabel)
          : accounts.accountLabel,
      accountIcon: accounts.accountIcon,
      accountType: accounts.accountType,
      accountToLabel:
        type === 'transfer' ? accounts.inflowAccountName : null,
      accountToIcon: accounts.accountToIcon,
      accountToType: accounts.accountToType,
      amountMinor: globalListSignedAmountMinor({
        type,
        incomeAmountMinor,
        expenseAmountMinor,
        transferAmountMinor,
      }),
    });

    counts.total += 1;
    if (type === 'income') counts.income += 1;
    else if (type === 'expense') counts.expense += 1;
    else counts.transfer += 1;

    if (!minDate || transactionDate < minDate) minDate = transactionDate;
    if (!maxDate || transactionDate > maxDate) maxDate = transactionDate;
  });

  if (errors.length > 0) {
    return {
      ok: false,
      errors,
      errorCount: errors.length,
      rowCount: dataRowIndexes.length,
      fileName,
    };
  }

  return {
    ok: true,
    rows: validated,
    counts,
    dateRange: minDate && maxDate ? { min: minDate, max: maxDate } : null,
    fileName,
  };
}
