import { trackerLastStatus } from '../domain/hubStatus';

describe('trackerLastStatus', () => {
  it('is Paid when settled, else due-in or overdue from due date', () => {
    expect(trackerLastStatus('2026-09-02', true, '2026-08-26')).toEqual({
      kind: 'paid',
    });
    expect(trackerLastStatus('2026-09-02', false, '2026-08-26')).toEqual({
      kind: 'due_in',
      days: 7,
    });
    expect(trackerLastStatus('2026-08-20', false, '2026-08-26')).toEqual({
      kind: 'overdue',
      days: 6,
    });
    expect(trackerLastStatus('2026-08-26', false, '2026-08-26')).toEqual({
      kind: 'due_in',
      days: 0,
    });
  });
});
