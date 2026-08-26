import {
  fullyPaidViaA11y,
  fullyPaidViaCompactLabel,
  fullyPaidViaPills,
} from '../ui/paidViaPaint';

describe('fullyPaidViaCompactLabel', () => {
  it('is Toggle, Payment, or Tog+Pay — nothing when unpaid', () => {
    expect(fullyPaidViaCompactLabel('unpaid')).toBeNull();
    expect(fullyPaidViaCompactLabel('toggle')).toBe('Toggle');
    expect(fullyPaidViaCompactLabel('maths')).toBe('Payment');
    expect(fullyPaidViaCompactLabel('both')).toBe('Tog+Pay');
  });
});

describe('fullyPaidViaPills', () => {
  it('shows Toggle, Payment, or both — nothing when unpaid', () => {
    expect(fullyPaidViaPills('unpaid')).toEqual([]);
    expect(fullyPaidViaPills('toggle')).toEqual([{ label: 'Toggle' }]);
    expect(fullyPaidViaPills('maths')).toEqual([{ label: 'Payment' }]);
    expect(fullyPaidViaPills('both')).toEqual([
      { label: 'Toggle' },
      { label: 'Payment' },
    ]);
  });

  it('names the path for a11y', () => {
    expect(fullyPaidViaA11y('unpaid')).toBeUndefined();
    expect(fullyPaidViaA11y('toggle')).toBe('Fully paid via toggle');
    expect(fullyPaidViaA11y('maths')).toBe('Fully paid via payment');
    expect(fullyPaidViaA11y('both')).toBe(
      'Fully paid via toggle and payment',
    );
  });
});
