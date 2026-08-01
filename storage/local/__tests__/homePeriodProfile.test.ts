import {
  encodeHomePeriodForRow,
  mapHomePeriodFromRow,
} from '../profile';

describe('mapHomePeriodFromRow / encodeHomePeriodForRow', () => {
  it('round-trips day with anchor', () => {
    const encoded = encodeHomePeriodForRow({
      mode: 'day',
      anchorIso: '2026-08-01',
    });
    expect(encoded).toEqual({
      home_period_type: 'day',
      home_period_custom_start: null,
      home_period_custom_end: null,
      home_period_anchor: '2026-08-01',
    });
    expect(mapHomePeriodFromRow(encoded)).toEqual({
      mode: 'day',
      anchorIso: '2026-08-01',
    });
  });

  it('round-trips month / week / year', () => {
    for (const mode of ['week', 'month', 'year'] as const) {
      const state = { mode, anchorIso: '2026-03-15' as const };
      expect(mapHomePeriodFromRow(encodeHomePeriodForRow(state))).toEqual(
        state,
      );
    }
  });

  it('round-trips custom range', () => {
    const state = {
      mode: 'custom' as const,
      startIso: '2026-01-01',
      endIso: '2026-01-10',
    };
    const encoded = encodeHomePeriodForRow(state);
    expect(encoded.home_period_type).toBe('custom');
    expect(encoded.home_period_custom_start).toBe('2026-01-01');
    expect(encoded.home_period_custom_end).toBe('2026-01-10');
    expect(mapHomePeriodFromRow(encoded)).toEqual(state);
  });

  it('encodes all_time as custom with null bounds; maps back', () => {
    const encoded = encodeHomePeriodForRow({ mode: 'all_time' });
    expect(encoded).toEqual({
      home_period_type: 'custom',
      home_period_custom_start: null,
      home_period_custom_end: null,
      home_period_anchor: null,
    });
    expect(mapHomePeriodFromRow(encoded)).toEqual({ mode: 'all_time' });
  });

  it('default month when type missing', () => {
    const mapped = mapHomePeriodFromRow({
      home_period_type: null,
      home_period_custom_start: null,
      home_period_custom_end: null,
      home_period_anchor: null,
    });
    // Falls through to defaultHomePeriodState() when type unknown —
    // null type is treated as 'month' path with today anchor via trim default.
    expect(mapped.mode).toBe('month');
  });

  it('rejects overlong custom on encode', () => {
    expect(() =>
      encodeHomePeriodForRow({
        mode: 'custom',
        startIso: '2026-01-01',
        endIso: '2027-12-31',
      }),
    ).toThrow(/360/);
  });
});
