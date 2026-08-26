import { cardGradients, colors, space } from '@/ui/theme/tokens';
import { groupCardBoxStyles } from '@/ui/components/groupCardBox';

import {
  budgetCardOnGrainWell,
  budgetGrainCardGap,
  budgetGrainHeadPaint,
  budgetGrainWellPaint,
  budgetGroupPanelStyles,
} from '../ui/budgetGrainPaint';

describe('budgetGrainPaint', () => {
  it('recesses the well so group cards lift off the bucket', () => {
    expect(budgetGrainWellPaint.backgroundColor).toBe(
      colors.backgroundElevated,
    );
    expect(budgetGrainWellPaint.backgroundColor).not.toBe(colors.surfaceAlt);
    expect(budgetGrainWellPaint.backgroundColor).not.toBe(
      groupCardBoxStyles.box.backgroundColor,
    );
  });

  it('paints the header band as surfaceAlt chrome (not the well)', () => {
    expect(budgetGrainHeadPaint.backgroundColor).toBe(colors.surfaceAlt);
    expect(budgetGrainHeadPaint.backgroundColor).not.toBe(
      budgetGrainWellPaint.backgroundColor,
    );
  });

  it('rims active cards with the custom GradientSurface edge', () => {
    expect(budgetCardOnGrainWell.borderColor).toBe(
      cardGradients.custom.borderColor,
    );
    expect(budgetCardOnGrainWell.borderColor).not.toBe(
      groupCardBoxStyles.box.borderColor,
    );
  });

  it('keeps a canvas-sized gutter between category cards', () => {
    expect(budgetGrainCardGap).toBe(space[12]);
  });

  it('shares the panel well with category boards', () => {
    expect(budgetGroupPanelStyles.panel.backgroundColor).toBe(
      budgetGrainWellPaint.backgroundColor,
    );
    expect(budgetGroupPanelStyles.head.backgroundColor).toBe(
      budgetGrainHeadPaint.backgroundColor,
    );
  });
});
