/**
 * Select option labels for TransactionForm (emoji + name).
 * Pure presentation helpers — no React / storage.
 */

import type { Account, TransactionType } from '@/storage/local';
import { resolveAccountEmoji } from '@/ui/components/EmojiIcon';
import { resolveMasterEmoji } from '@/ui/emoji/masterEmoji';

export function masterOptionLabel(
  icon: string | null | undefined,
  name: string,
): string {
  const emoji = resolveMasterEmoji(icon);
  return emoji ? `${emoji} ${name}` : name;
}

export function accountOptionLabel(account: Account): string {
  return `${resolveAccountEmoji(account.icon, account.type)} ${account.name}`;
}

export const TYPE_OPTIONS: { key: TransactionType; label: string }[] = [
  { key: 'expense', label: 'Expense' },
  { key: 'income', label: 'Income' },
  { key: 'transfer', label: 'Transfer' },
];
