/**
 * Fake transaction payload for UI prototypes only.
 * Long strings on purpose — layouts must not ellipsize masters.
 * Emoji icons mirror production master/account glyphs.
 */

export type PrototypeMode = 'detail' | 'edit' | 'add';

export type PrototypeAttachment = {
  id: string;
  name: string;
  /** image | pdf | other */
  kind: 'image' | 'pdf' | 'other';
};

export type PrototypeTxnSample = {
  type: 'expense' | 'income' | 'transfer';
  amountLabel: string;
  currencySymbol: string;
  dateLabel: string;
  timeLabel: string;
  accountLabel: string;
  accountIcon: string;
  transferToLabel: string | null;
  transferToIcon: string | null;
  categoryLabel: string;
  categoryIcon: string;
  subcategoryLabel: string;
  subcategoryIcon: string;
  paymentModeLabel: string;
  paymentModeIcon: string;
  payeeLabel: string;
  payeeIcon: string;
  payeeFieldTitle: string;
  tags: string[];
  remarks: string;
  cashbackLabel: string;
  cashbackAmountLabel: string;
  linkedLabel: string | null;
  reconciled: boolean;
  displayId: string;
  smsSnippet: string | null;
  attachments: PrototypeAttachment[];
};

/** Expense with long names — stress-test truncation. */
export const SAMPLE_EXPENSE: PrototypeTxnSample = {
  type: 'expense',
  amountLabel: '2,450.00',
  currencySymbol: '₹',
  /** Closed date format: dd MMM yyyy */
  dateLabel: '03 Aug 2026',
  timeLabel: '2:30 PM',
  accountLabel: 'HDFC Bank Salary Account',
  accountIcon: '🏦',
  transferToLabel: null,
  transferToIcon: null,
  categoryLabel: 'Food & Dining · Restaurants and cafés',
  categoryIcon: '🍽️',
  subcategoryLabel: 'Delivery apps & cloud kitchens',
  subcategoryIcon: '🛵',
  paymentModeLabel: 'UPI · Google Pay (personal handle)',
  paymentModeIcon: '📱',
  payeeLabel: 'Swiggy Instamart Super Store — Koramangala 5th Block',
  payeeIcon: '🏪',
  payeeFieldTitle: 'Payee',
  tags: ['Family dinner', 'Work-from-home treat', 'Q3 lifestyle'],
  remarks:
    'Office late dinner after sprint review. Split later with Arjun. Keep receipt photo in attachments when production form ships.',
  cashbackLabel: '5%',
  cashbackAmountLabel: '+₹122.50',
  linkedLabel: 'TX-1042 · 28 Jul · Refund for cancelled order #SW-99102',
  reconciled: true,
  displayId: 'TX-1287',
  smsSnippet:
    'HDFC Bank: Rs.2,450.00 debited from a/c **4521 on 03-Aug-26 to SWIGGY*INSTAMART. Avl bal Rs.84,210.40',
  attachments: [
    { id: 'a1', name: 'receipt-swiggy-03aug.jpg', kind: 'image' },
    { id: 'a2', name: 'order-summary.pdf', kind: 'pdf' },
  ],
};

/** Empty-ish add seed (same chrome, sparse values). */
export const SAMPLE_ADD: PrototypeTxnSample = {
  type: 'expense',
  amountLabel: '',
  currencySymbol: '₹',
  dateLabel: 'Today',
  timeLabel: 'Now',
  accountLabel: 'HDFC Bank Salary Account',
  accountIcon: '🏦',
  transferToLabel: null,
  transferToIcon: null,
  categoryLabel: '',
  categoryIcon: '',
  subcategoryLabel: '',
  subcategoryIcon: '',
  paymentModeLabel: '',
  paymentModeIcon: '',
  payeeLabel: '',
  payeeIcon: '',
  payeeFieldTitle: 'Payee',
  tags: [],
  remarks: '',
  cashbackLabel: '',
  cashbackAmountLabel: '',
  linkedLabel: null,
  reconciled: false,
  displayId: 'New',
  smsSnippet: null,
  attachments: [],
};

export function sampleForMode(mode: PrototypeMode): PrototypeTxnSample {
  if (mode === 'add') return SAMPLE_ADD;
  return SAMPLE_EXPENSE;
}
