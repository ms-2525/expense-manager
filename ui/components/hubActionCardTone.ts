import { colors } from '@/ui/theme/tokens';

/** Backup & Restore nested hubs (Excel, Full backup, Attachments). */
export type HubActionCardTone = 'primary' | 'export' | 'masters';

export function hubActionCardPalette(tone: HubActionCardTone) {
  if (tone === 'export') {
    return {
      iconColor: colors.moneyPositive,
      border: 'rgba(61, 222, 122, 0.45)',
      wellBg: colors.successSoft,
      wellBorder: 'rgba(61, 222, 122, 0.4)',
      chevronBorder: 'rgba(61, 222, 122, 0.35)',
    };
  }
  if (tone === 'masters') {
    return {
      iconColor: colors.btnWarningLabel,
      border: 'rgba(200, 160, 50, 0.45)',
      wellBg: colors.btnWarningBg,
      wellBorder: 'rgba(200, 160, 50, 0.4)',
      chevronBorder: 'rgba(200, 160, 50, 0.35)',
    };
  }
  return {
    iconColor: colors.primaryBright,
    border: 'rgba(28, 108, 255, 0.5)',
    wellBg: colors.primarySoft,
    wellBorder: 'rgba(28, 108, 255, 0.45)',
    chevronBorder: 'rgba(28, 108, 255, 0.35)',
  };
}
