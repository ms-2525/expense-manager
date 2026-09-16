/**
 * When the card reminder Save should open Android's "Alarms & reminders" page.
 *
 * - Bell Off → never.
 * - Bell just turned On → always (the user is enabling the timed feature).
 * - Bell already On (install enabled it before the exact-alarm step shipped)
 *   → once per install, so those installs get the grant without a toggle.
 */
export function shouldAskCardExactAlarm(input: {
  enabled: boolean;
  persistedEnabled: boolean;
  alreadyAsked: boolean;
}): boolean {
  if (!input.enabled) return false;
  if (!input.persistedEnabled) return true;
  return !input.alreadyAsked;
}
