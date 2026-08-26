import { colors } from '@/ui/theme/tokens';

import { hubActionCardPalette } from '../hubActionCardTone';

describe('hubActionCardPalette', () => {
  it('paints export green, masters amber, and primary blue', () => {
    expect(hubActionCardPalette('export').iconColor).toBe(colors.moneyPositive);
    expect(hubActionCardPalette('masters').iconColor).toBe(
      colors.btnWarningLabel,
    );
    expect(hubActionCardPalette('primary').iconColor).toBe(colors.primaryBright);
  });
});
