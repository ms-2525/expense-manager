import {
  buildStatementWindows,
  buildStatementWindowsFromHistory,
  isStatementCycleWindow,
  listUpcomingStatementCloseIsos,
  openStatementWindow,
  previousStatementCloseIso,
  shiftStatementCycleWindow,
  statementCloseIso,
  statementCycleWindowForDate,
} from '../statementWindows';

describe('statementCloseIso / short-month clamp', () => {
  it('clamps cycle day 31 in February (non-leap)', () => {
    expect(statementCloseIso(2026, 2, 31)).toBe('2026-02-28');
  });

  it('clamps cycle day 31 in February (leap)', () => {
    expect(statementCloseIso(2024, 2, 31)).toBe('2024-02-29');
  });

  it('clamps cycle day 31 in April (30 days)', () => {
    expect(statementCloseIso(2026, 4, 31)).toBe('2026-04-30');
  });

  it('keeps day 15 unchanged', () => {
    expect(statementCloseIso(2026, 3, 15)).toBe('2026-03-15');
  });
});

describe('previousStatementCloseIso', () => {
  it('returns prior month close when before is mid-cycle', () => {
    // Before 2026-08-15 close → previous is 2026-07-15
    expect(previousStatementCloseIso('2026-08-15', 15)).toBe('2026-07-15');
  });

  it('skips same-month close when before equals that close', () => {
    // Strictly before 15 Aug → July close
    expect(previousStatementCloseIso('2026-08-16', 15)).toBe('2026-08-15');
  });
});

describe('statementCycleWindowForDate', () => {
  it('uses the cycle that contains month-end (31 Aug → 16 Aug–15 Sep)', () => {
    expect(statementCycleWindowForDate('2026-08-31', 15)).toEqual({
      startIso: '2026-08-16',
      endIso: '2026-09-15',
    });
  });

  it('stays on the closing cycle through the close civil day', () => {
    expect(statementCycleWindowForDate('2026-08-15', 15)).toEqual({
      startIso: '2026-07-16',
      endIso: '2026-08-15',
    });
  });

  it('maps August month-start (1 Aug) to 16 Jul–15 Aug', () => {
    expect(statementCycleWindowForDate('2026-08-01', 15)).toEqual({
      startIso: '2026-07-16',
      endIso: '2026-08-15',
    });
  });
});

describe('shiftStatementCycleWindow', () => {
  const asOf = '2026-08-30';

  it('steps older and newer along statement closes', () => {
    expect(
      shiftStatementCycleWindow({
        startIso: '2026-07-16',
        endIso: '2026-08-15',
        billingCycleDay: 15,
        dir: 1,
        asOfIso: asOf,
      }),
    ).toEqual({ startIso: '2026-06-16', endIso: '2026-07-15' });
    expect(
      shiftStatementCycleWindow({
        startIso: '2026-07-16',
        endIso: '2026-08-15',
        billingCycleDay: 15,
        dir: -1,
        asOfIso: asOf,
      }),
    ).toEqual({ startIso: '2026-08-16', endIso: '2026-09-15' });
  });

  it('does not step newer than the open cycle', () => {
    expect(
      shiftStatementCycleWindow({
        startIso: '2026-08-16',
        endIso: '2026-09-15',
        billingCycleDay: 15,
        dir: -1,
        asOfIso: asOf,
      }),
    ).toBeNull();
  });

  it('recognises an exact cycle window', () => {
    expect(isStatementCycleWindow('2026-07-16', '2026-08-15', 15)).toBe(true);
    expect(isStatementCycleWindow('2026-08-01', '2026-08-31', 15)).toBe(false);
  });
});

describe('openStatementWindow — period inclusive + open-through-close-day', () => {
  const cycle = 15;
  const grace = 20;

  it('period is day after previous close → close inclusive (C=15 → 16 Jul–15 Aug)', () => {
    // On 10 Aug 2026, open closes 15 Aug; start = 16 Jul
    const open = openStatementWindow('2026-08-10', cycle, grace);
    expect(open.startIso).toBe('2026-07-16');
    expect(open.closeIso).toBe('2026-08-15');
    expect(open.dueIso).toBe('2026-09-04'); // 15 Aug + 20
    expect(open.isOpen).toBe(true);
  });

  it('stays open on the entire statement-close civil day', () => {
    const open = openStatementWindow('2026-08-15', cycle, grace);
    expect(open.closeIso).toBe('2026-08-15');
    expect(open.startIso).toBe('2026-07-16');
  });

  it('rolls to next close the calendar day after close', () => {
    const open = openStatementWindow('2026-08-16', cycle, grace);
    expect(open.closeIso).toBe('2026-09-15');
    expect(open.startIso).toBe('2026-08-16');
    expect(open.dueIso).toBe('2026-10-05'); // 15 Sep + 20
  });
});

describe('listUpcomingStatementCloseIsos', () => {
  it('returns closes whose morning-after fire sits in the 6-month window', () => {
    expect(listUpcomingStatementCloseIsos('2026-08-15', 17, 6)).toEqual([
      '2026-08-17',
      '2026-09-17',
      '2026-10-17',
      '2026-11-17',
      '2026-12-17',
      '2027-01-17',
    ]);
  });

  it('starts at next month when today is already past this month close', () => {
    expect(listUpcomingStatementCloseIsos('2026-08-18', 5, 6)[0]).toBe(
      '2026-09-05',
    );
  });
});

describe('openStatementWindow — grace across month boundaries', () => {
  it('15 Mar + 20 grace → due 4 Apr', () => {
    // Today before March close
    const open = openStatementWindow('2026-03-10', 15, 20);
    expect(open.closeIso).toBe('2026-03-15');
    expect(open.dueIso).toBe('2026-04-04');
  });

  it('31 Jan (clamped) + 18 grace → due 18 Feb from January close', () => {
    // Cycle day 31 → Jan close 31 Jan; open through 31 Jan
    const open = openStatementWindow('2026-01-20', 31, 18);
    expect(open.closeIso).toBe('2026-01-31');
    expect(open.dueIso).toBe('2026-02-18');
  });

  it('April cycle day 31 clamps close to 30 Apr then +18 → 18 May', () => {
    const open = openStatementWindow('2026-04-10', 31, 18);
    expect(open.closeIso).toBe('2026-04-30');
    expect(open.dueIso).toBe('2026-05-18');
  });
});

describe('buildStatementWindows', () => {
  it('returns open + N closed, newest first', () => {
    const windows = buildStatementWindows('2026-08-10', 15, 20, 3);
    expect(windows).toHaveLength(4);
    expect(windows[0].isOpen).toBe(true);
    expect(windows[0].closeIso).toBe('2026-08-15');

    expect(windows[1].isOpen).toBe(false);
    expect(windows[1].closeIso).toBe('2026-07-15');
    expect(windows[1].startIso).toBe('2026-06-16');
    expect(windows[1].dueIso).toBe('2026-08-04');

    expect(windows[2].closeIso).toBe('2026-06-15');
    expect(windows[3].closeIso).toBe('2026-05-15');
  });

  it('defaults to 12 closed windows (fixed-count helper)', () => {
    const windows = buildStatementWindows('2026-08-10', 15, 20);
    expect(windows).toHaveLength(13);
    expect(windows.filter((w) => w.isOpen)).toHaveLength(1);
    expect(windows.filter((w) => !w.isOpen)).toHaveLength(12);
  });

  it('fails fast on invalid cycle day or grace', () => {
    expect(() => openStatementWindow('2026-08-10', 0, 20)).toThrow(
      /Billing cycle day/i,
    );
    expect(() => openStatementWindow('2026-08-10', 15, 0)).toThrow(
      /grace/i,
    );
    expect(() => openStatementWindow('2026-08-10', 15, 50)).toThrow(
      /grace/i,
    );
  });
});

describe('buildStatementWindowsFromHistory', () => {
  it('includes all closed windows from historyFrom through open (not capped at 12)', () => {
    // From Mar 2025 → Aug 2026 ≈ 17 closed months + open
    const windows = buildStatementWindowsFromHistory(
      '2026-08-10',
      15,
      20,
      '2025-03-01',
    );
    expect(windows[0]!.isOpen).toBe(true);
    const closed = windows.filter((w) => !w.isOpen);
    expect(closed.length).toBeGreaterThan(12);
    // Oldest closed close is on/after history start
    const oldest = closed[closed.length - 1]!;
    expect(oldest.closeIso >= '2025-03-01').toBe(true);
    // No closed window before history
    expect(closed.every((w) => w.closeIso >= '2025-03-01')).toBe(true);
  });

  it('stops before closes strictly earlier than historyFrom', () => {
    const windows = buildStatementWindowsFromHistory(
      '2026-08-10',
      15,
      20,
      '2026-06-01',
    );
    const closed = windows.filter((w) => !w.isOpen);
    // Closes: Jul 15, Jun 15 (May 15 is before Jun 1)
    expect(closed.map((w) => w.closeIso)).toEqual([
      '2026-07-15',
      '2026-06-15',
    ]);
  });
});
