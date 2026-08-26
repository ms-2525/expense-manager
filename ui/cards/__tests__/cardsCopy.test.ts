import {
  CYCLE_PAYMENT_PENDING_LABEL,
  inNextDaysLabel,
  lastDueDatePillLabel,
  lastStatementDaysLabel,
  pastDaysLabel,
} from '../cardsCopy';

describe('cycle status chips', () => {
  it('shortens unpaid to Pymt pending so the period fits one line', () => {
    expect(CYCLE_PAYMENT_PENDING_LABEL).toBe('Pymt pending');
  });
});

describe('inNextDaysLabel', () => {
  it('uses today / tomorrow instead of in next 0/1 days', () => {
    expect(inNextDaysLabel(0)).toBe('today');
    expect(inNextDaysLabel(1)).toBe('tomorrow');
    expect(inNextDaysLabel(17)).toBe('in next 17 days');
  });
});

describe('pastDaysLabel', () => {
  it('uses today / yesterday / N days ago', () => {
    expect(pastDaysLabel(0)).toBe('today');
    expect(pastDaysLabel(1)).toBe('yesterday');
    expect(pastDaysLabel(12)).toBe('12 days ago');
  });
});

describe('last statement date pills', () => {
  it('treats last statement close as past (or today)', () => {
    expect(lastStatementDaysLabel(-12)).toBe('12 days ago');
    expect(lastStatementDaysLabel(-1)).toBe('yesterday');
    expect(lastStatementDaysLabel(0)).toBe('today');
  });
});

describe('last due date pills', () => {
  it('counts down until paid, then Paid', () => {
    expect(lastDueDatePillLabel({ kind: 'due_in', days: 17 })).toBe(
      'in next 17 days',
    );
    expect(lastDueDatePillLabel({ kind: 'due_in', days: 0 })).toBe('today');
    expect(lastDueDatePillLabel({ kind: 'overdue', days: 3 })).toBe(
      'Overdue 3 days',
    );
    expect(lastDueDatePillLabel({ kind: 'paid' })).toBe('Paid');
  });
});
