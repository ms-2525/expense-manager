import type { CreditCardHubFields } from '@/domain/creditCardStatus';

import {
  showHubDueSoonWarning,
  showHubOverdueWarning,
} from '../hubDueSoon';

function hub(
  last: CreditCardHubFields['last'],
  incomplete = false,
): CreditCardHubFields {
  return {
    accountId: 'a1',
    name: 'Card',
    icon: null,
    archived: false,
    incomplete,
    outstandingMinor: 0,
    outstandingDisplayMinor: 0,
    current: null,
    last,
    limit: null,
  };
}

function last(
  kind: 'due_in' | 'overdue' | 'paid',
  pendingMinor: number,
): CreditCardHubFields['last'] {
  return {
    periodStartIso: '2026-07-01',
    periodEndIso: '2026-07-31',
    statementDateIso: '2026-07-31',
    statementDays: -10,
    dueDateIso: '2026-08-20',
    dueMinor: 5_000_00,
    paidMinor: 5_000_00 - pendingMinor,
    pendingMinor,
    status: { kind, days: kind === 'paid' ? undefined : 5 },
  };
}

describe('showHubDueSoonWarning', () => {
  it('is off with no last statement or incomplete billing', () => {
    expect(showHubDueSoonWarning(hub(null))).toBe(false);
    expect(showHubDueSoonWarning(hub(last('due_in', 5_000_00), true))).toBe(
      false,
    );
  });

  it('is on only when last is still due and at least ₹1 is pending', () => {
    expect(showHubDueSoonWarning(hub(last('due_in', 5_000_00)))).toBe(true);
    expect(showHubDueSoonWarning(hub(last('due_in', 100)))).toBe(true);
    expect(showHubDueSoonWarning(hub(last('due_in', 99)))).toBe(false);
    expect(showHubDueSoonWarning(hub(last('due_in', 0)))).toBe(false);
  });

  it('is off when overdue or paid', () => {
    expect(showHubDueSoonWarning(hub(last('overdue', 5_000_00)))).toBe(false);
    expect(showHubDueSoonWarning(hub(last('paid', 0)))).toBe(false);
  });
});

describe('showHubOverdueWarning', () => {
  it('is off with no last statement or incomplete billing', () => {
    expect(showHubOverdueWarning(hub(null))).toBe(false);
    expect(showHubOverdueWarning(hub(last('overdue', 5_000_00), true))).toBe(
      false,
    );
  });

  it('is on only when last is overdue and at least ₹1 is pending', () => {
    expect(showHubOverdueWarning(hub(last('overdue', 5_000_00)))).toBe(true);
    expect(showHubOverdueWarning(hub(last('overdue', 100)))).toBe(true);
    expect(showHubOverdueWarning(hub(last('overdue', 99)))).toBe(false);
    expect(showHubOverdueWarning(hub(last('overdue', 0)))).toBe(false);
  });

  it('is off when due soon or paid', () => {
    expect(showHubOverdueWarning(hub(last('due_in', 5_000_00)))).toBe(false);
    expect(showHubOverdueWarning(hub(last('paid', 0)))).toBe(false);
  });
});
