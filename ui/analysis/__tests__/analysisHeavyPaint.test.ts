import { buildAnalysisWindow, buildCustomAnalysisWindow } from '@/domain/analysis';

import {
  analysisChromeWindowCaughtUp,
  analysisHeavyBodyBusy,
} from '../analysisHeavyPaint';

describe('analysisChromeWindowCaughtUp', () => {
  it('is false while custom chrome is ahead of a month window', () => {
    const month = buildAnalysisWindow('month', 4, 1, 0);
    expect(
      analysisChromeWindowCaughtUp(
        {
          grain: 'month',
          periodOffset: 0,
          customStartIso: '2026-07-16',
          customEndIso: '2026-08-15',
        },
        month,
      ),
    ).toBe(false);
  });

  it('is true when the loaded custom window matches the field', () => {
    const window = buildCustomAnalysisWindow(
      '2026-07-16',
      '2026-08-15',
      'month',
    );
    expect(
      analysisChromeWindowCaughtUp(
        {
          grain: 'month',
          periodOffset: 0,
          customStartIso: '2026-07-16',
          customEndIso: '2026-08-15',
        },
        window,
      ),
    ).toBe(true);
  });

  it('is true for matching grain offset and false when the load is still behind', () => {
    const now = buildAnalysisWindow('month', 4, 1, 0);
    expect(
      analysisChromeWindowCaughtUp(
        {
          grain: 'month',
          periodOffset: 0,
          customStartIso: null,
          customEndIso: null,
        },
        now,
      ),
    ).toBe(true);
    expect(
      analysisChromeWindowCaughtUp(
        {
          grain: 'month',
          periodOffset: 1,
          customStartIso: null,
          customEndIso: null,
        },
        now,
      ),
    ).toBe(false);
  });
});

describe('analysisHeavyBodyBusy', () => {
  it('keeps the spinner up while a cashback filter yield is in flight', () => {
    expect(analysisHeavyBodyBusy(true)).toBe(true);
    expect(analysisHeavyBodyBusy(false)).toBe(false);
  });
});
