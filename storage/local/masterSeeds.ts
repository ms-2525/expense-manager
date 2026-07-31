/**
 * Starter master pack (PRD §27.16 / ticket 04).
 * Icons = single emoji (same scheme as Accounts).
 */

import type { CategoryKind } from '@/domain/masters';

export type StarterSubcategory = {
  name: string;
  icon: string | null;
};

export type StarterCategory = {
  name: string;
  kind: CategoryKind;
  icon: string | null;
  /** Subcategory names under this category (optional). */
  subcategories?: StarterSubcategory[];
};

export type StarterPaymentMode = {
  name: string;
  icon: string | null;
};

/** User starter categories (not system). Order = initial sort_order after Others. */
export const STARTER_CATEGORIES: StarterCategory[] = [
  {
    name: 'Food',
    kind: 'expense',
    icon: '🍔',
    subcategories: [
      { name: 'Groceries', icon: '🛒' },
      { name: 'Dining out', icon: '🍽️' },
    ],
  },
  { name: 'Transport', kind: 'expense', icon: '🚗' },
  { name: 'Rent', kind: 'expense', icon: '🏠' },
  { name: 'Shopping', kind: 'expense', icon: '🛒' },
  { name: 'Bills', kind: 'expense', icon: '🧾' },
  { name: 'Health', kind: 'expense', icon: '🏥' },
  { name: 'Entertainment', kind: 'expense', icon: '🎬' },
  { name: 'Salary', kind: 'income', icon: '💰' },
  { name: 'Freelance', kind: 'income', icon: '👔' },
  { name: 'Interest', kind: 'income', icon: '📈' },
];

export const STARTER_PAYMENT_MODES: StarterPaymentMode[] = [
  { name: 'UPI', icon: '📱' },
  { name: 'Card', icon: '💳' },
  { name: 'Net banking', icon: '🏦' },
  { name: 'Cash', icon: '💵' },
  { name: 'Wallet', icon: '👛' },
];

/**
 * Default cashback % quick-picks (display percent → stored as basis points ×100).
 * User can edit/add/remove in Settings → Cashback rates.
 */
export const STARTER_CASHBACK_PERCENTS = [1, 2, 3, 4, 5] as const;
