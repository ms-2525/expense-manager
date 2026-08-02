/**
 * Build full export workbook from transactions + name/balance maps.
 * Data columns: PRD §14.4.1.
 */

import './polyfill';
import ExcelJS from 'exceljs';

import {
  formatBpAsPercent,
  minorToDisplay,
  signedCashbackAmountMinor,
} from '@/domain/money';
import { transactionPrimaryAmountMinor } from '@/domain/transactions';
import type { Transaction } from '@/storage/local';
import { transactionStatusLabel } from '@/storage/local';

import {
  appendMasterSheets,
  type MasterExportPayload,
} from './exportMasters';
import { DATA_SHEET_NAME, EXPORT_HEADERS, joinExportList } from './headers';

export type ExportNameMaps = {
  accountName: Map<string, string>;
  categoryName: Map<string, string>;
  subcategoryName: Map<string, string>;
  paymentModeName: Map<string, string>;
  payeeName: Map<string, string>;
  tagNames: Map<string, string[]>;
  /** uuid → display id for linked column */
  displayIdByUuid: Map<string, string>;
  /** transaction id → original filenames (list order) */
  attachmentNames: Map<string, string[]>;
  /** transaction id → total attachment bytes (sum of all files on that tx) */
  attachmentBytesTotal: Map<string, number>;
  /** transaction id → outflow account balance after this line */
  outflowBalanceAfterMinor: Map<string, number>;
  /** transaction id → inflow account balance after this line */
  inflowBalanceAfterMinor: Map<string, number>;
};

function amountDisplay(minor: number): string | number {
  if (minor === 0) return '';
  return minorToDisplay(minor);
}

function balanceDisplay(
  map: Map<string, number>,
  txId: string,
): string | number {
  const v = map.get(txId);
  if (v === undefined) return '';
  return minorToDisplay(v);
}

/** Calculated cashback ₹ for export (not stored authority). Blank if none. */
function cashbackAmountDisplay(tx: Transaction): string | number {
  if (tx.cashbackPercentBp <= 0 || tx.type === 'transfer') return '';
  const signed = signedCashbackAmountMinor(
    transactionPrimaryAmountMinor(tx),
    tx.cashbackPercentBp,
    tx.type,
  );
  if (signed === 0) return '';
  return minorToDisplay(signed);
}

/**
 * Total attachment size as MB with two decimals (e.g. 0.22), even for small files.
 * 1 MB = 1024² bytes (same base as Settings attachments UI).
 */
export function formatAttachmentBytesAsMb(totalBytes: number): string {
  if (!Number.isFinite(totalBytes) || totalBytes <= 0) return '';
  return (totalBytes / (1024 * 1024)).toFixed(2);
}

function attachmentBytesDisplay(
  map: Map<string, number>,
  txId: string,
): string {
  const total = map.get(txId);
  if (total == null || total <= 0) return '';
  return formatAttachmentBytesAsMb(total);
}

export type BuildExportWorkbookOptions = {
  /** When true, append global master sheets (Icon column where applicable). */
  includeMasters?: boolean;
  masters?: MasterExportPayload | null;
};

export function buildExportWorkbook(
  transactions: readonly Transaction[],
  names: ExportNameMaps,
  options?: BuildExportWorkbookOptions,
): ExcelJS.Workbook {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Expense Manager';
  workbook.created = new Date();

  if (options?.includeMasters && options.masters) {
    // Masters first so CA sees lists before Transactions (template order-like).
    appendMasterSheets(workbook, options.masters);
  }

  const sheet = workbook.addWorksheet(DATA_SHEET_NAME);
  sheet.addRow([...EXPORT_HEADERS]);
  const header = sheet.getRow(1);
  header.font = { bold: true };

  for (const tx of transactions) {
    const tags = joinExportList(names.tagNames.get(tx.id) ?? []);
    const attachments = joinExportList(
      names.attachmentNames.get(tx.id) ?? [],
    );
    const linkedDisplay = tx.linkedTransactionId
      ? (names.displayIdByUuid.get(tx.linkedTransactionId) ?? '')
      : '';

    sheet.addRow([
      tx.displayId,
      tx.transactionDate,
      tx.transactionTime ?? '',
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
      balanceDisplay(names.outflowBalanceAfterMinor, tx.id),
      tx.inflowAccountId
        ? (names.accountName.get(tx.inflowAccountId) ?? '')
        : '',
      balanceDisplay(names.inflowBalanceAfterMinor, tx.id),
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
      cashbackAmountDisplay(tx),
      linkedDisplay,
      tx.isReconciled ? 'Yes' : 'No',
      transactionStatusLabel(tx.status),
      tx.smsBody ?? '',
      attachments,
      attachmentBytesDisplay(names.attachmentBytesTotal, tx.id),
      tx.createdAt,
      tx.updatedAt,
    ]);
  }

  EXPORT_HEADERS.forEach((h, i) => {
    const width =
      h === 'SMS Text'
        ? 40
        : h === 'Attachments' || h === 'Remarks'
          ? 28
          : h === 'Created At' || h === 'Updated At'
            ? 24
            : Math.max(12, h.length + 2);
    sheet.getColumn(i + 1).width = width;
  });

  return workbook;
}
