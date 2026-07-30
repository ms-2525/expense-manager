/**
 * Starter master pack (PRD §27.16 / ticket 04).
 * Exact names chosen at build time; system Others always included separately.
 */

import type { CategoryKind } from '@/domain/masters';

export type StarterCategory = {
  name: string;
  kind: CategoryKind;
  icon: string | null;
  /** Subcategory names under this category (optional). */
  subcategories?: string[];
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
    icon: 'restaurant-outline',
    subcategories: ['Groceries', 'Dining out'],
  },
  { name: 'Transport', kind: 'expense', icon: 'car-outline' },
  { name: 'Rent', kind: 'expense', icon: 'home-outline' },
  { name: 'Shopping', kind: 'expense', icon: 'cart-outline' },
  { name: 'Bills', kind: 'expense', icon: 'receipt-outline' },
  { name: 'Health', kind: 'expense', icon: 'medkit-outline' },
  { name: 'Entertainment', kind: 'expense', icon: 'film-outline' },
  { name: 'Salary', kind: 'income', icon: 'cash-outline' },
  { name: 'Freelance', kind: 'income', icon: 'briefcase-outline' },
  { name: 'Interest', kind: 'income', icon: 'trending-up-outline' },
];

export const STARTER_PAYMENT_MODES: StarterPaymentMode[] = [
  { name: 'UPI', icon: 'phone-portrait-outline' },
  { name: 'Card', icon: 'card-outline' },
  { name: 'Net banking', icon: 'globe-outline' },
  { name: 'Cash', icon: 'cash-outline' },
  { name: 'Wallet', icon: 'wallet-outline' },
];
