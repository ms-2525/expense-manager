import {
  REMARKS_INPUT_PAD_V,
  REMARKS_LINE_HEIGHT,
  REMARKS_ONE_LINE_WELL_HEIGHT,
  remarksContentHeightFromNative,
  remarksInputHeight,
  remarksIsBlankFloor,
  remarksMaxContentHeight,
} from '@/ui/components/remarksFieldHeight';
import { space } from '@/ui/theme/tokens';

describe('remarksFieldHeight', () => {
  it('treats empty and spaces as a one-line floor, but keeps an explicit newline', () => {
    expect(remarksIsBlankFloor('')).toBe(true);
    expect(remarksIsBlankFloor('   ')).toBe(true);
    expect(remarksIsBlankFloor('\n')).toBe(false);
    expect(remarksIsBlankFloor('hi')).toBe(false);
  });

  it('keeps blank notes at one line even when Android reports padded / extra-line contentSize', () => {
    expect(
      remarksContentHeightFromNative(REMARKS_ONE_LINE_WELL_HEIGHT, '', {
        includesVerticalPadding: true,
      }),
    ).toBe(REMARKS_LINE_HEIGHT);
    expect(
      remarksContentHeightFromNative(2 * REMARKS_LINE_HEIGHT, '', {
        includesVerticalPadding: false,
      }),
    ).toBe(REMARKS_LINE_HEIGHT);
    expect(remarksInputHeight(REMARKS_LINE_HEIGHT)).toBe(
      REMARKS_ONE_LINE_WELL_HEIGHT,
    );
  });

  it('strips vertical padding from Android TextInput contentSize', () => {
    const oneLinePadded = REMARKS_LINE_HEIGHT + 2 * REMARKS_INPUT_PAD_V;
    expect(
      remarksContentHeightFromNative(oneLinePadded, 'hi', {
        includesVerticalPadding: true,
      }),
    ).toBe(REMARKS_LINE_HEIGHT);

    const twoLinePadded = 2 * REMARKS_LINE_HEIGHT + 2 * REMARKS_INPUT_PAD_V;
    expect(
      remarksContentHeightFromNative(twoLinePadded, 'hello\nworld', {
        includesVerticalPadding: true,
      }),
    ).toBe(2 * REMARKS_LINE_HEIGHT);
    expect(
      remarksInputHeight(2 * REMARKS_LINE_HEIGHT),
    ).toBe(twoLinePadded);
  });

  it('does not strip padding from the measure layer (text-only height)', () => {
    expect(
      remarksContentHeightFromNative(2 * REMARKS_LINE_HEIGHT, 'hello\nworld', {
        includesVerticalPadding: false,
      }),
    ).toBe(2 * REMARKS_LINE_HEIGHT);
    expect(
      remarksContentHeightFromNative(66, 'long wrapped notes here', {
        includesVerticalPadding: false,
      }),
    ).toBe(66);
  });

  it('caps at max lines and floors at one line', () => {
    expect(remarksMaxContentHeight(8)).toBe(8 * REMARKS_LINE_HEIGHT);
    expect(
      remarksContentHeightFromNative(400, 'lots\nof\nlines', {
        includesVerticalPadding: false,
        maxLines: 8,
      }),
    ).toBe(8 * REMARKS_LINE_HEIGHT);
    expect(
      remarksContentHeightFromNative(0, 'hi', {
        includesVerticalPadding: false,
      }),
    ).toBe(REMARKS_LINE_HEIGHT);
  });

  it('matches the shared one-line well token', () => {
    expect(REMARKS_ONE_LINE_WELL_HEIGHT).toBe(space[52]);
    expect(REMARKS_INPUT_PAD_V).toBe(space[12]);
  });
});
