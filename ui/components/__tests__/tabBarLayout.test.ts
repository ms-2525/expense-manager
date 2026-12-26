import {
  FLOATING_TAB_BAR_HEIGHT,
  TAB_BAR_SCROLL_AIR,
  tabBarBottomLift,
  tabBarScrollPadding,
} from '@/ui/components/tabBarLayout';
import { layout } from '@/ui/theme/tokens';

describe('tabBarLayout', () => {
  it('uses the shared screen bottom padding as the air above the floating bar', () => {
    expect(TAB_BAR_SCROLL_AIR).toBe(layout.screenBottomPadding);
  });

  it('scroll clearance is bar height + shared air + bottom lift', () => {
    expect(tabBarScrollPadding(24)).toBe(
      FLOATING_TAB_BAR_HEIGHT +
        layout.screenBottomPadding +
        tabBarBottomLift(24),
    );
  });
});
