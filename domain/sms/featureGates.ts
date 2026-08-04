import type { SmsCandidate } from './types';

export type SmsFeatureToggleState = {
  parsingEnabled: boolean;
  liveNotificationsEnabled: boolean;
};

/** Live tray alerts require parsing On and live notifications On. */
export function shouldNotifyLiveSms(
  toggles: SmsFeatureToggleState,
  candidate: Pick<SmsCandidate, 'amountMinor'> | null | undefined,
): boolean {
  if (!toggles.parsingEnabled || !toggles.liveNotificationsEnabled) {
    return false;
  }
  return candidate?.amountMinor != null;
}
