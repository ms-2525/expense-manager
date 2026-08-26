import {
  billTrackerPaidVia,
  cyclePendingMinor,
  enteredPaymentSumMinor,
  isBillTrackerCyclePaid,
  mathsCoversStatement,
  paymentSumMinor,
} from '../domain/paid';

describe('isBillTrackerCyclePaid', () => {
  it('auto-pays only when statement and payments exist and payments cover statement', () => {
    expect(
      isBillTrackerCyclePaid({
        statementAmountMinor: 10_000_00,
        paymentSumMinor: 10_000_00,
        paymentCount: 1,
        ticked: false,
      }),
    ).toBe(true);
    expect(
      isBillTrackerCyclePaid({
        statementAmountMinor: 10_000_00,
        paymentSumMinor: 4_000_00,
        paymentCount: 2,
        ticked: false,
      }),
    ).toBe(false);
  });

  it('does not auto-pay when statement is missing (tick only)', () => {
    expect(
      isBillTrackerCyclePaid({
        statementAmountMinor: null,
        paymentSumMinor: 5_000_00,
        paymentCount: 1,
        ticked: false,
      }),
    ).toBe(false);
  });

  it('does not auto-pay when no payment rows (tick only)', () => {
    expect(
      isBillTrackerCyclePaid({
        statementAmountMinor: 10_000_00,
        paymentSumMinor: 0,
        paymentCount: 0,
        ticked: false,
      }),
    ).toBe(false);
  });

  it('tick is sticky even when maths do not cover', () => {
    expect(
      isBillTrackerCyclePaid({
        statementAmountMinor: 10_000_00,
        paymentSumMinor: 2_000_00,
        paymentCount: 1,
        ticked: true,
      }),
    ).toBe(true);
    expect(
      isBillTrackerCyclePaid({
        statementAmountMinor: null,
        paymentSumMinor: 0,
        paymentCount: 0,
        ticked: true,
      }),
    ).toBe(true);
  });
});

describe('billTrackerPaidVia', () => {
  it('splits toggle, payments, both, and unpaid', () => {
    expect(billTrackerPaidVia({ ticked: true, mathsCovers: false })).toBe(
      'toggle',
    );
    expect(billTrackerPaidVia({ ticked: false, mathsCovers: true })).toBe(
      'maths',
    );
    expect(billTrackerPaidVia({ ticked: true, mathsCovers: true })).toBe(
      'both',
    );
    expect(billTrackerPaidVia({ ticked: false, mathsCovers: false })).toBe(
      'unpaid',
    );
  });
});

describe('mathsCoversStatement', () => {
  it('requires statement plus at least one payment', () => {
    expect(
      mathsCoversStatement({
        statementAmountMinor: 0,
        paymentSumMinor: 0,
        paymentCount: 0,
      }),
    ).toBe(false);
    expect(
      mathsCoversStatement({
        statementAmountMinor: 0,
        paymentSumMinor: 0,
        paymentCount: 1,
      }),
    ).toBe(true);
  });
});

describe('paymentSumMinor / pending', () => {
  it('sums payments and pending is due minus paid', () => {
    expect(
      paymentSumMinor([
        { amountMinor: 100 },
        { amountMinor: 250 },
      ]),
    ).toBe(350);
    expect(cyclePendingMinor(1000, 350)).toBe(650);
    expect(cyclePendingMinor(null, 350)).toBeNull();
  });

  it('paints Paid as null when there are no payment rows', () => {
    expect(enteredPaymentSumMinor([])).toBeNull();
    expect(enteredPaymentSumMinor([{ amountMinor: 100 }])).toBe(100);
  });
});
