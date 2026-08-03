import { SYSTEM_OTHERS_ICON } from '@/domain/masters';

import { isLetterOrNumberIcon } from '../letterIcon';

describe('isLetterOrNumberIcon', () => {
  it('detects Latin letters and digits', () => {
    expect(isLetterOrNumberIcon('A')).toBe(true);
    expect(isLetterOrNumberIcon('s')).toBe(true);
    expect(isLetterOrNumberIcon('7')).toBe(true);
    expect(isLetterOrNumberIcon('  B  ')).toBe(true);
  });

  it('detects system Others glyph and enclosed S (U+1F162)', () => {
    expect(isLetterOrNumberIcon(SYSTEM_OTHERS_ICON)).toBe(true);
    expect(isLetterOrNumberIcon('\u{1F162}')).toBe(true);
  });

  it('rejects empty and true emoji', () => {
    expect(isLetterOrNumberIcon('')).toBe(false);
    expect(isLetterOrNumberIcon(null)).toBe(false);
    expect(isLetterOrNumberIcon('🍔')).toBe(false);
    expect(isLetterOrNumberIcon('🏦')).toBe(false);
    expect(isLetterOrNumberIcon('💳')).toBe(false);
  });
});
