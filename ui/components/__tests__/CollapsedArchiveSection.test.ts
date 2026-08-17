import { archiveSectionToggleLabel } from '../CollapsedArchiveSection';

describe('archiveSectionToggleLabel', () => {
  it('names the dashed field like Analysis View all categories', () => {
    expect(archiveSectionToggleLabel(false, 2)).toBe('Show archive · 2');
    expect(archiveSectionToggleLabel(true, 2)).toBe('Hide archive · 2');
  });
});

