import { colors } from '@/ui/theme/tokens';

import type { BudgetBarTone } from '../domain';

export type BudgetCountBucket = 'ok' | 'warning' | 'red';

export function budgetToneBucket(
  tone: BudgetBarTone | null,
): BudgetCountBucket | null {
  if (tone == null) return null;
  if (tone === 'under' || tone === 'cleared') return 'ok';
  if (tone === 'close') return 'warning';
  return 'red';
}

export function barColor(tone: BudgetBarTone | null): string | null {
  if (tone === 'under' || tone === 'cleared') return colors.moneyPositive;
  if (tone === 'close') return colors.btnWarningLabel;
  if (tone === 'over' || tone === 'behind') return colors.moneyNegative;
  if (tone === 'exceeded') return colors.accentRed;
  return null;
}

/** Grain count pills — same hues as the bar (success / warning / danger chips). */
export function budgetCountPaint(bucket: BudgetCountBucket): {
  color: string;
  borderColor: string;
  backgroundColor: string;
} {
  if (bucket === 'ok') {
    return {
      color: colors.moneyPositive,
      borderColor: colors.btnSuccessBorder,
      backgroundColor: colors.btnSuccessBg,
    };
  }
  if (bucket === 'warning') {
    return {
      color: colors.btnWarningLabel,
      borderColor: colors.btnWarningBorder,
      backgroundColor: colors.btnWarningBg,
    };
  }
  return {
    color: colors.moneyNegative,
    borderColor: colors.btnDangerBorder,
    backgroundColor: colors.btnDangerBg,
  };
}

/** % / remaining text — same hue as the bar; muted when the card is not in this box. */
export function toneLabelColor(
  tone: BudgetBarTone | null,
  active: boolean,
): string {
  if (!active) return colors.textMuted;
  return barColor(tone) ?? colors.textPrimary;
}
