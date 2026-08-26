import { colors } from '@/ui/theme/tokens';

import { groupCardBoxStyles } from '../groupCardBox';

describe('groupCardBoxStyles', () => {
  it('paints the darker surface shell (not the inner custom gradient)', () => {
    expect(groupCardBoxStyles.box.backgroundColor).toBe(colors.surface);
  });

  it('shares header hairline and inner slice padding', () => {
    expect(groupCardBoxStyles.header.borderBottomColor).toBe(
      colors.strokeStrong,
    );
    expect(groupCardBoxStyles.inner.paddingVertical).toBe(8);
    expect(groupCardBoxStyles.inner.paddingHorizontal).toBe(10);
  });

  it('highlights with the same primary flash as Subcategories', () => {
    expect(groupCardBoxStyles.highlighted.borderColor).toBe(
      colors.primaryBright,
    );
    expect(groupCardBoxStyles.highlighted.backgroundColor).toBe(
      colors.primarySoft,
    );
  });
});
