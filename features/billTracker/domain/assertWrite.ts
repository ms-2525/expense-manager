/**
 * Tracker master write rules (name + billing day + grace). No credit limit.
 */

import {
  MAX_PAYMENT_GRACE_DAYS,
  MIN_PAYMENT_GRACE_DAYS,
} from '@/domain/dates';

import { assertBillTrackerName } from './name';
import type { BillTrackerWriteInput } from './types';

export function assertTrackerWrite(
  input: BillTrackerWriteInput,
): BillTrackerWriteInput {
  const name = assertBillTrackerName(input.name);
  const day = input.billingCycleDay;
  if (!Number.isInteger(day) || day < 1 || day > 31) {
    throw new Error('Billing cycle day must be a whole number from 1 to 31.');
  }
  const grace = input.paymentGraceDays;
  if (
    !Number.isInteger(grace) ||
    grace < MIN_PAYMENT_GRACE_DAYS ||
    grace > MAX_PAYMENT_GRACE_DAYS
  ) {
    throw new Error(
      `Payment grace period must be a whole number from ${MIN_PAYMENT_GRACE_DAYS} to ${MAX_PAYMENT_GRACE_DAYS}.`,
    );
  }
  return {
    name,
    icon: input.icon?.trim() ? input.icon.trim() : null,
    billingCycleDay: day,
    paymentGraceDays: grace,
  };
}

export function assertPaymentAmountMinor(amountMinor: number): void {
  if (!Number.isInteger(amountMinor) || amountMinor <= 0) {
    throw new Error('Enter an amount greater than zero.');
  }
}
