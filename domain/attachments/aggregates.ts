export type AttachmentAggregateRow = {
  byteSize: number;
  /** False after data-only restore when metadata remains but file is gone. */
  bytesPresent: boolean;
};

export type AttachmentAggregates = {
  count: number;
  totalBytes: number;
};

/** Count all rows; missing files contribute 0 toward total size. */
export function attachmentAggregates(
  items: readonly AttachmentAggregateRow[],
): AttachmentAggregates {
  let totalBytes = 0;
  for (const row of items) {
    if (row.bytesPresent) totalBytes += row.byteSize;
  }
  return { count: items.length, totalBytes };
}
