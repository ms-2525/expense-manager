import { trackerStatementPair } from '../domain/cycleWindows';

describe('trackerStatementPair', () => {
  it('keeps cycle day 13 open on the 13th; last close is the previous month', () => {
    const pair = trackerStatementPair('2026-08-13', 13, 20);
    expect(pair.current.isOpen).toBe(true);
    expect(pair.current.closeIso).toBe('2026-08-13');
    expect(pair.current.dueIso).toBe('2026-09-02');
    expect(pair.lastClosed?.closeIso).toBe('2026-07-13');
    expect(pair.lastClosed?.isOpen).toBe(false);
  });

  it('after close day, last is this month and current is next close', () => {
    const pair = trackerStatementPair('2026-08-14', 13, 20);
    expect(pair.lastClosed?.closeIso).toBe('2026-08-13');
    expect(pair.current.closeIso).toBe('2026-09-13');
    expect(pair.current.isOpen).toBe(true);
  });
});
