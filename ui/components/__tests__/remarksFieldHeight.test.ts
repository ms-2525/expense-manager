import {
  REMARKS_INPUT_PAD_V,
  REMARKS_LINE_HEIGHT,
  REMARKS_ONE_LINE_WELL_HEIGHT,
  remarksGrowHeight,
  remarksIsBlankFloor,
  remarksMaxInputHeight,
} from '@/ui/components/remarksFieldHeight';
import { space } from '@/ui/theme/tokens';

describe('remarksFieldHeight', () => {
  it('treats empty and spaces as a one-line floor, but keeps an explicit newline', () => {
    expect(remarksIsBlankFloor('')).toBe(true);
    expect(remarksIsBlankFloor('   ')).toBe(true);
    expect(remarksIsBlankFloor('\n')).toBe(false);
    expect(remarksIsBlankFloor('hi')).toBe(false);
  });

  it('keeps blank notes at the one-line well even when native reports extra height', () => {
    expect(
      remarksGrowHeight(REMARKS_ONE_LINE_WELL_HEIGHT, '', {
        contentSizeIncludesPadding: true,
      }),
    ).toBe(REMARKS_ONE_LINE_WELL_HEIGHT);
    expect(
      remarksGrowHeight(2 * REMARKS_LINE_HEIGHT + 2 * REMARKS_INPUT_PAD_V, '', {
        contentSizeIncludesPadding: true,
      }),
    ).toBe(REMARKS_ONE_LINE_WELL_HEIGHT);
  });

  it('uses Android contentSize as the view height (padding already included)', () => {
    const twoLinePadded = 2 * REMARKS_LINE_HEIGHT + 2 * REMARKS_INPUT_PAD_V;
    expect(
      remarksGrowHeight(twoLinePadded, 'hello\nworld', {
        contentSizeIncludesPadding: true,
      }),
    ).toBe(twoLinePadded);
  });

  it('adds vertical pad when contentSize is text-only (iOS)', () => {
    expect(
      remarksGrowHeight(2 * REMARKS_LINE_HEIGHT, 'hello\nworld', {
        contentSizeIncludesPadding: false,
      }),
    ).toBe(2 * REMARKS_LINE_HEIGHT + 2 * REMARKS_INPUT_PAD_V);
  });

  it('caps at max lines', () => {
    expect(remarksMaxInputHeight(8)).toBe(
      8 * REMARKS_LINE_HEIGHT + 2 * REMARKS_INPUT_PAD_V,
    );
    expect(
      remarksGrowHeight(400, 'lots\nof\nlines', {
        contentSizeIncludesPadding: true,
        maxLines: 8,
      }),
    ).toBe(remarksMaxInputHeight(8));
  });

  it('matches the shared one-line well token', () => {
    expect(REMARKS_ONE_LINE_WELL_HEIGHT).toBe(space[52]);
    expect(REMARKS_INPUT_PAD_V).toBe(space[12]);
  });
});
