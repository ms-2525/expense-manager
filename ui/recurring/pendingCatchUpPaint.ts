/**
 * Catch-up header door: a loading or failed count of 0 is not “nothing pending”.
 * Settings → Recurring still opens catch-up until a load succeeds with 0.
 * Home may hide the icon when the last good count is 0.
 */

export function settingsCatchUpDoorOpens(input: {
  loadSucceeded: boolean;
  count: number;
}): boolean {
  return !input.loadSucceeded || input.count > 0;
}
