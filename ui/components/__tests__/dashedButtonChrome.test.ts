import {
  DASHED_BUTTON_BORDER_WIDTH,
  dashedButtonChrome,
} from '@/ui/components/dashedButtonChrome';
import { colors } from '@/ui/theme/tokens';

describe('dashedButtonChrome', () => {
  it('keeps dashed strokeStrong on the day-pill soft wash', () => {
    expect(DASHED_BUTTON_BORDER_WIDTH).toBe(1.5);
    expect(dashedButtonChrome.field.borderStyle).toBe('dashed');
    expect(dashedButtonChrome.field.borderColor).toBe(colors.strokeStrong);
    expect(dashedButtonChrome.field.backgroundColor).toBeDefined();
    expect(dashedButtonChrome.label.color).toBe(colors.primaryInk);
  });
});
