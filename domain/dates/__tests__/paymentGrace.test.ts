import {
  addCalendarDaysIso,
  addCalendarMonthsIso,
  clampDayOfMonth,
  daysInMonth,
  PAYMENT_GRACE_PERIOD_HINT,
  paymentDueFromGraceLabel,
  parsePaymentGraceDaysInput,
} from '../paymentGrace';

describe('daysInMonth / clampDayOfMonth', () => {
  it('handles February and 31-day months', () => {
    expect(daysInMonth(2026, 2)).toBe(28);
    expect(daysInMonth(2024, 2)).toBe(29);
    expect(daysInMonth(2026, 4)).toBe(30);
    expect(clampDayOfMonth(2026, 2, 31)).toBe(28);
    expect(clampDayOfMonth(2026, 1, 15)).toBe(15);
  });
});

describe('addCalendarDaysIso', () => {
  it('adds across month lengths (15 Mar + 20 = 4 Apr)', () => {
    expect(addCalendarDaysIso('2026-03-15', 20)).toBe('2026-04-04');
  });

  it('handles 31-day statement into next month', () => {
    expect(addCalendarDaysIso('2026-01-31', 18)).toBe('2026-02-18');
  });
});

describe('addCalendarMonthsIso', () => {
  it('adds six months across year end', () => {
    expect(addCalendarMonthsIso('2026-08-15', 6)).toBe('2027-02-15');
  });
});

describe('paymentDueFromGraceLabel', () => {
  it('describes 15 cycle + 20 grace from a fixed reference month', () => {
    // Reference in March 2026 → statement 15 Mar → due 4 Apr
    const label = paymentDueFromGraceLabel(15, 20, 'DD-MM-YYYY', '2026-03-10');
    expect(label).toContain('Due 20 days after statement');
    expect(label).toContain('15-03-2026');
    expect(label).toContain('04-04-2026');
  });

  it('uses the Settings date format for the example dates', () => {
    const mmDd = paymentDueFromGraceLabel(15, 20, 'MM-DD-YYYY', '2026-03-10');
    expect(mmDd).toContain('03-15-2026');
    expect(mmDd).toContain('04-04-2026');
    expect(mmDd).not.toContain('15 Mar 2026');

    const iso = paymentDueFromGraceLabel(15, 20, 'YYYY-MM-DD', '2026-03-10');
    expect(iso).toContain('2026-03-15');
    expect(iso).toContain('2026-04-04');

    const mmm = paymentDueFromGraceLabel(15, 20, 'DD-MMM-YYYY', '2026-03-10');
    expect(mmm).toContain('15-Mar-2026');
    expect(mmm).toContain('04-Apr-2026');
  });

  it('clamps cycle day 31 in April (30 days) then adds grace', () => {
    // Statement 30 Apr 2026 + 18 = 18 May 2026
    const label = paymentDueFromGraceLabel(31, 18, 'DD-MM-YYYY', '2026-04-01');
    expect(label).toContain('30-04-2026');
    expect(label).toContain('18-05-2026');
  });
});

describe('PAYMENT_GRACE_PERIOD_HINT', () => {
  it('puts e.g. in the FieldLabel brackets', () => {
    expect(PAYMENT_GRACE_PERIOD_HINT).toBe('days after statement, e.g. 18–20');
  });
});

describe('parsePaymentGraceDaysInput', () => {
  it('parses common issuer grace', () => {
    expect(parsePaymentGraceDaysInput('18')).toBe(18);
    expect(parsePaymentGraceDaysInput('20')).toBe(20);
  });

  it('rejects empty and out of range', () => {
    expect(parsePaymentGraceDaysInput('')).toBeNull();
    expect(parsePaymentGraceDaysInput('0')).toBeNull();
    expect(parsePaymentGraceDaysInput('50')).toBeNull();
  });
});
