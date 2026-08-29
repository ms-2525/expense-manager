import { colors } from '@/ui/theme/tokens';

/** Backup & Restore nested hubs (Excel, Full backup, Attachments). */
export type HubActionCardTone = 'primary' | 'export' | 'masters';

export function hubActionCardPalette(tone: HubActionCardTone) {
  if (tone === 'export') {
    return {
      iconColor: colors.moneyPositive,
      border: colors.successA45,
      wellBg: colors.successSoft,
      wellBorder: colors.successA40,
      chevronBorder: colors.successA35,
    };
  }
  if (tone === 'masters') {
    return {
      iconColor: colors.btnWarningLabel,
      border: colors.goldA45,
      wellBg: colors.btnWarningBg,
      wellBorder: colors.goldA40,
      chevronBorder: colors.goldA35,
    };
  }
  return {
    iconColor: colors.primaryInk,
    border: colors.btnPrimaryBorder,
    wellBg: colors.primarySoft,
    wellBorder: colors.btnPrimaryBorder,
    chevronBorder: colors.primaryGlow,
  };
}
