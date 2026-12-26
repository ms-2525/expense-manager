import { landscapeOverlayBackAction } from '../calendarSheetHost';

describe('landscapeOverlayBackAction', () => {
  it('closes the list first while a hosted sheet is open', () => {
    expect(landscapeOverlayBackAction(true)).toBe('dismiss-sheet');
  });

  it('leaves landscape when the list is not open', () => {
    expect(landscapeOverlayBackAction(false)).toBe('close-landscape');
  });
});
