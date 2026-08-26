import { assertPaymentAmountMinor, assertTrackerWrite } from '../domain/assertWrite';

describe('assertTrackerWrite', () => {
  it('requires name, cycle day 1–31, and grace 1–45', () => {
    expect(
      assertTrackerWrite({
        name: '  HDFC CC 2  ',
        icon: '',
        billingCycleDay: 15,
        paymentGraceDays: 20,
      }),
    ).toEqual({
      name: 'HDFC CC 2',
      icon: null,
      billingCycleDay: 15,
      paymentGraceDays: 20,
    });
    expect(() =>
      assertTrackerWrite({
        name: 'x',
        icon: null,
        billingCycleDay: 0,
        paymentGraceDays: 20,
      }),
    ).toThrow(/1 to 31/);
    expect(() =>
      assertTrackerWrite({
        name: 'x',
        icon: null,
        billingCycleDay: 15,
        paymentGraceDays: 46,
      }),
    ).toThrow(/1 to 45/);
  });
});

describe('assertPaymentAmountMinor', () => {
  it('rejects zero and non-integers', () => {
    expect(() => assertPaymentAmountMinor(0)).toThrow(/greater than zero/);
    expect(() => assertPaymentAmountMinor(1.5)).toThrow(/greater than zero/);
    expect(() => assertPaymentAmountMinor(1)).not.toThrow();
  });
});
