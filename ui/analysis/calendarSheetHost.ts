/**
 * Where the cash-flow calendar day/chip transaction list renders.
 * Landscape is already a Modal — never stack CenteredOverlay on it.
 */

export type CalendarSheetHost = 'none' | 'modal' | 'hosted';

export function calendarTransactionSheetHost(
  landscape: boolean,
  sheetVisible: boolean,
): CalendarSheetHost {
  if (!sheetVisible) return 'none';
  return landscape ? 'hosted' : 'modal';
}

/** Rail / Android Back while the wide calendar is open. */
export function landscapeOverlayBackAction(
  sheetVisible: boolean,
): 'dismiss-sheet' | 'close-landscape' {
  return sheetVisible ? 'dismiss-sheet' : 'close-landscape';
}
