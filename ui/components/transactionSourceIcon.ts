/**
 * Maps transaction source status → icon config for ledger rows.
 * Manual / missing status → null (no marker).
 */

import type { ComponentProps } from 'react';
import { Feather, Ionicons } from '@expo/vector-icons';

import type { TransactionStatus } from '@/storage/local';

type IoniconName = ComponentProps<typeof Ionicons>['name'];
type FeatherName = ComponentProps<typeof Feather>['name'];

export type TransactionSourceIconConfig =
  | {
      library: 'ionicons';
      name: IoniconName;
      accessibilityLabel: string;
    }
  | {
      library: 'feather';
      name: FeatherName;
      accessibilityLabel: string;
    };

/** Glyph size under amount (matches prototype source-indicator density). */
export const TRANSACTION_SOURCE_ICON_SIZE = 15;

/**
 * Icon-only source marker for non-manual statuses.
 * Returns null for manual / unknown / missing.
 */
export function transactionSourceIcon(
  status: TransactionStatus | null | undefined,
): TransactionSourceIconConfig | null {
  switch (status) {
    case 'sms':
      return {
        library: 'ionicons',
        name: 'chatbubble-outline',
        accessibilityLabel: 'SMS',
      };
    case 'recurring':
      return {
        library: 'ionicons',
        name: 'sync-outline',
        accessibilityLabel: 'Recurring',
      };
    case 'excel_import':
      return {
        library: 'feather',
        name: 'table',
        accessibilityLabel: 'Excel import',
      };
    default:
      return null;
  }
}
