import { fillColumnWidths } from '../analysisMatrixFill';

describe('fillColumnWidths', () => {
  it('keeps min widths when the row is narrower than the mins', () => {
    expect(fillColumnWidths(100, [104, 104])).toEqual([104, 104]);
  });

  it('keeps min widths before layout (available 0)', () => {
    expect(fillColumnWidths(0, [104, 118])).toEqual([104, 118]);
  });

  it('stretches columns to fill leftover width, remainder on the last', () => {
    expect(fillColumnWidths(300, [104, 104])).toEqual([150, 150]);
    expect(fillColumnWidths(301, [104, 104])).toEqual([150, 151]);
  });
});
