/**
 * Shared recent-list paging for Global Transactions + account ledger Recent.
 * Change `RECENT_TXN_PAGE_SIZE` once to update both screens.
 */

export const RECENT_TXN_PAGE_SIZE = 100;

export function recentTxnLoadNextLabel(
  pageSize: number = RECENT_TXN_PAGE_SIZE,
): string {
  return `Load next ${pageSize}`;
}
