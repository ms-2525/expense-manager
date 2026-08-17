import type { AttachmentParentKind } from './parentLabel';

export type AttachmentAggregateRow = {
  byteSize: number;
  /** False after data-only restore when metadata remains but file is gone. */
  bytesPresent: boolean;
  parentKind?: AttachmentParentKind;
  parentId?: string | null;
};

export type AttachmentAggregates = {
  count: number;
  /** Attachment records on a transaction (not account notes). */
  transactionFileCount: number;
  foundCount: number;
  notFoundCount: number;
  /** Distinct transactions that have at least one attachment. */
  transactionCount: number;
  /** Distinct transactions that have at least one file on this phone. */
  foundTransactionCount: number;
  /** Distinct transactions that have at least one missing file. */
  notFoundTransactionCount: number;
  totalBytes: number;
};

/** Count all rows; missing files contribute 0 toward total size. */
export function attachmentAggregates(
  items: readonly AttachmentAggregateRow[],
): AttachmentAggregates {
  let totalBytes = 0;
  let transactionFileCount = 0;
  let foundCount = 0;
  let notFoundCount = 0;
  const transactionIds = new Set<string>();
  const foundTransactionIds = new Set<string>();
  const notFoundTransactionIds = new Set<string>();

  for (const row of items) {
    if (row.bytesPresent) {
      totalBytes += row.byteSize;
      foundCount += 1;
    } else {
      notFoundCount += 1;
    }
    if (row.parentKind === 'transaction') {
      transactionFileCount += 1;
      if (row.parentId) {
        transactionIds.add(row.parentId);
        if (row.bytesPresent) foundTransactionIds.add(row.parentId);
        else notFoundTransactionIds.add(row.parentId);
      }
    }
  }

  return {
    count: items.length,
    transactionFileCount,
    foundCount,
    notFoundCount,
    transactionCount: transactionIds.size,
    foundTransactionCount: foundTransactionIds.size,
    notFoundTransactionCount: notFoundTransactionIds.size,
    totalBytes,
  };
}
