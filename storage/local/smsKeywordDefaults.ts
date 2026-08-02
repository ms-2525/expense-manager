/**
 * Default global SMS keyword chips — seeded on first open (PRD-sms §5.1).
 * Aligned to prototype/sms-helper expense/income/skip/currency groups.
 */

import type { SmsKeywordGroups } from '@/domain/sms';

export type { SmsKeywordGroups };

export const DEFAULT_SMS_KEYWORDS: SmsKeywordGroups = {
  expense: [
    'debited',
    'debit',
    'spent',
    'spend',
    'paid',
    'purchase',
    'transferred',
    'withdrawn',
    'dr',
    'made a payment',
  ],
  income: [
    'credited',
    'credit',
    'received',
    'deposited',
    'receive',
    'deposit',
    'cr',
    'cashback',
  ],
  skip: [
    'otp',
    'minimum due',
    'statement',
    'alert',
    'offer',
    'loan approved',
    'due on',
    'verification code',
    'PIN',
    'ignore if',
    'promotional',
    'kyc',
  ],
  currency: ['INR', '₹', 'Rs', 'Rs.', 'rupees', 'INR.'],
  excludeAccountNumbers: [],
};
