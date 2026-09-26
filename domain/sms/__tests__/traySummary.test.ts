import { formatSmsTraySummary } from '../traySummary';

describe('formatSmsTraySummary', () => {
  it('joins amount, payee, date, and time with pipes', () => {
    expect(
      formatSmsTraySummary({
        amount: 'Rs 1651.75',
        payee: 'MakeMyTrip',
        date: '22-09-2026',
        time: '10:22',
      }),
    ).toBe('Rs 1651.75 | MakeMyTrip | 22-09-2026 | 10:22');
  });

  it('omits a missing payee and a missing time', () => {
    expect(
      formatSmsTraySummary({
        amount: '-₹1,250.00',
        payee: null,
        date: '03-08-2026',
        time: '   ',
      }),
    ).toBe('-₹1,250.00 | 03-08-2026');
  });

  it('keeps amount only when nothing else was parsed', () => {
    expect(formatSmsTraySummary({ amount: 'INR 500.00' })).toBe('INR 500.00');
  });

  it('drops a blank amount rather than leading with a pipe', () => {
    expect(
      formatSmsTraySummary({
        amount: '  ',
        payee: 'Cafe',
        date: '01-01-2026',
        time: '09:00',
      }),
    ).toBe('Cafe | 01-01-2026 | 09:00');
  });
});
