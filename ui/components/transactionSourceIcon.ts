/**
 * Maps transaction source status → icon config for ledger rows.
 * Manual / missing status → null (no marker).
 */

import type { ComponentProps } from 'react';
import { Ionicons } from '@expo/vector-icons';

import type { TransactionStatus } from '@/storage/local';

type IoniconName = ComponentProps<typeof Ionicons>['name'];

export type TransactionSourceIconConfig = {
  name: IoniconName;
  accessibilityLabel: string;
};

/** Glyph size under amount (matches prototype source-indicator density). */
export const TRANSACTION_SOURCE_ICON_SIZE = 15;

/**
 * Icon-only source marker for non-manual statuses.
 * Chrome class = Ionicons. Returns null for manual / unknown / missing.
 */
export function transactionSourceIcon(
  status: TransactionStatus | null | undefined,
): TransactionSourceIconConfig | null {
  switch (status) {
    case 'sms':
      return {
        name: 'chatbubble-outline',
        accessibilityLabel: 'SMS',
      };
    case 'recurring':
      return {
        name: 'sync-outline',
        accessibilityLabel: 'Recurring',
      };
    case 'excel_import':
      return {
        name: 'grid-outline',
        accessibilityLabel: 'Excel import',
      };
    default:
      return null;
  }
}
