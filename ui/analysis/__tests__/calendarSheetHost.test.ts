import {
  calendarTransactionSheetHost,
  landscapeOverlayBackAction,
} from '../calendarSheetHost';

describe('calendarTransactionSheetHost', () => {
  it('is none when the sheet is closed', () => {
    expect(calendarTransactionSheetHost(false, false)).toBe('none');
    expect(calendarTransactionSheetHost(true, false)).toBe('none');
  });

  it('uses the portrait Modal sheet when the wide calendar is closed', () => {
    expect(calendarTransactionSheetHost(false, true)).toBe('modal');
  });

  it('hosts the same sheet inside landscape (never a second Modal)', () => {
    expect(calendarTransactionSheetHost(true, true)).toBe('hosted');
  });
});

describe('landscapeOverlayBackAction', () => {
  it('closes the list first while a hosted sheet is open', () => {
    expect(landscapeOverlayBackAction(true)).toBe('dismiss-sheet');
  });

  it('leaves landscape when the list is not open', () => {
    expect(landscapeOverlayBackAction(false)).toBe('close-landscape');
  });
});
