import { FORM_ACTION_PRESS_PROPS } from '@/ui/components/AppPressable';
import {
  PRESS_MOVE_CANCEL_PX,
  movementExceedsPressCancel,
} from '@/ui/components/pressMoveCancel';

describe('movementExceedsPressCancel', () => {
  it('allows small wiggles within the threshold', () => {
    expect(movementExceedsPressCancel(100, 100, 100, 100)).toBe(false);
    expect(
      movementExceedsPressCancel(100, 100, 100 + PRESS_MOVE_CANCEL_PX, 100),
    ).toBe(false);
    expect(
      movementExceedsPressCancel(100, 100, 100, 100 + PRESS_MOVE_CANCEL_PX),
    ).toBe(false);
  });

  it('cancels on horizontal swipe past threshold', () => {
    expect(
      movementExceedsPressCancel(100, 100, 100 + PRESS_MOVE_CANCEL_PX + 1, 100),
    ).toBe(true);
    expect(
      movementExceedsPressCancel(100, 100, 100 - PRESS_MOVE_CANCEL_PX - 1, 100),
    ).toBe(true);
  });

  it('cancels on vertical swipe past threshold', () => {
    expect(
      movementExceedsPressCancel(100, 100, 100, 100 + PRESS_MOVE_CANCEL_PX + 1),
    ).toBe(true);
    expect(
      movementExceedsPressCancel(100, 100, 100, 100 - PRESS_MOVE_CANCEL_PX - 1),
    ).toBe(true);
  });

  it('cancels on diagonal movement past threshold', () => {
    const d = PRESS_MOVE_CANCEL_PX + 1;
    expect(movementExceedsPressCancel(0, 0, d, d)).toBe(true);
  });
});

describe('FORM_ACTION_PRESS_PROPS', () => {
  it('disables cancel-on-move for form CTAs (Save/Cancel/Delete)', () => {
    // Contract: Button + FormFooter spread this so deliberate taps always fire.
    expect(FORM_ACTION_PRESS_PROPS.cancelOnMove).toBe(false);
  });
});
