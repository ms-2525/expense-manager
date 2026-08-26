import { billTrackerPaymentRowCopy } from '../ui/paymentRowCopy';

describe('billTrackerPaymentRowCopy', () => {
  it('puts weekday date and money on one accessibility line', () => {
    expect(
      billTrackerPaymentRowCopy(
        '2026-08-26',
        1_500_00,
        '₹',
        'DD-MMM-YYYY',
        'indian',
      ),
    ).toEqual({
      date: '26-Aug-2026 · Wed',
      amount: '₹1,500.00',
      accessibilityLabel: '26-Aug-2026 · Wed, ₹1,500.00. Edit or delete.',
    });
  });
});
