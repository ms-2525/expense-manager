/**
 * Build full export workbook from transactions + master name maps.
 */

import './polyfill';
import ExcelJS from 'exceljs';

import { minorToDisplay } from '@/domain/money';
import { formatBpAsPercent } from '@/domain/money';
import type { Transaction } from '@/storage/local';
import { transactionStatusLabel } from '@/storage/local';

import { DATA_SHEET_NAME, EXPORT_HEADERS } from './headers';

export type ExportNameMaps = {
  accountName: Map<string, string>;
  categoryName: Map<string, string>;
  subcategoryName: Map<string, string>;
  paymentModeName: Map<string, string>;
  payeeName: Map<string, string>;
  tagNames: Map<string, string[]>;
  /** uuid → display id for linked column */
  displayIdByUuid: Map<string, string>;
};

function amountDisplay(minor: number): string | number {
  if (minor === 0) return '';
  return minorToDisplay(minor);
}

export function buildExportWorkbook(
  transactions: readonly Transaction[],
  names: ExportNameMaps,
): ExcelJS.Workbook {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Expanager';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet(DATA_SHEET_NAME);
  sheet.addRow([...EXPORT_HEADERS]);
  const header = sheet.getRow(1);
  header.font = { bold: true };

  for (const tx of transactions) {
    const tags = (names.tagNames.get(tx.id) ?? []).join('; ');
    const linkedDisplay = tx.linkedTransactionId
      ? (names.displayIdByUuid.get(tx.linkedTransactionId) ?? '')
      : '';

    sheet.addRow([
      tx.displayId,
      tx.transactionDate,
      tx.type === 'income'
        ? 'Income'
        : tx.type === 'expense'
          ? 'Expense'
          : 'Transfer',
      amountDisplay(tx.incomeAmountMinor),
      amountDisplay(tx.expenseAmountMinor),
      amountDisplay(tx.transferAmountMinor),
      tx.outflowAccountId
        ? (names.accountName.get(tx.outflowAccountId) ?? '')
        : '',
      tx.inflowAccountId
        ? (names.accountName.get(tx.inflowAccountId) ?? '')
        : '',
      tx.categoryId ? (names.categoryName.get(tx.categoryId) ?? '') : '',
      tx.subcategoryId
        ? (names.subcategoryName.get(tx.subcategoryId) ?? '')
        : '',
      tx.paymentModeId
        ? (names.paymentModeName.get(tx.paymentModeId) ?? '')
        : '',
      tags,
      tx.payeeId ? (names.payeeName.get(tx.payeeId) ?? '') : '',
      tx.remarks ?? '',
      tx.cashbackPercentBp > 0
        ? formatBpAsPercent(tx.cashbackPercentBp)
        : '',
      linkedDisplay,
      tx.isReconciled ? 'Yes' : 'No',
      transactionStatusLabel(tx.status),
    ]);
  }

  EXPORT_HEADERS.forEach((h, i) => {
    sheet.getColumn(i + 1).width = Math.max(12, h.length + 2);
  });

  return workbook;
}
