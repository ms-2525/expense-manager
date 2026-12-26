/**
 * Rail / Android Back while the wide cash-flow calendar (Modal) is open.
 * Its day/chip transaction list is hosted inside that Modal pane; portrait
 * opens the full-page `/analysis/transactions` route instead.
 */
export function landscapeOverlayBackAction(
  sheetVisible: boolean,
): 'dismiss-sheet' | 'close-landscape' {
  return sheetVisible ? 'dismiss-sheet' : 'close-landscape';
}
