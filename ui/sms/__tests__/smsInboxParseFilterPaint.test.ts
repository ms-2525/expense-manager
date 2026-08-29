import { SMS_INBOX_PARSE_FILTERS_OFF } from '@/domain/sms';

import {
  buildSmsInboxParseFilterChips,
  smsInboxMatchCountAccessibilityLabel,
  smsInboxParseFilterChipAccessibilityLabel,
  smsInboxParseFilterChipLabel,
} from '../smsInboxParseFilterPaint';

describe('smsInboxParseFilterChipLabel', () => {
  it('uses the field name while off', () => {
    expect(
      smsInboxParseFilterChipLabel('account', SMS_INBOX_PARSE_FILTERS_OFF),
    ).toBe('Account');
    expect(
      smsInboxParseFilterChipLabel('date', SMS_INBOX_PARSE_FILTERS_OFF),
    ).toBe('Date');
    expect(
      smsInboxParseFilterChipLabel('time', SMS_INBOX_PARSE_FILTERS_OFF),
    ).toBe('Time');
    expect(
      smsInboxParseFilterChipLabel('amount', SMS_INBOX_PARSE_FILTERS_OFF),
    ).toBe('Amount');
  });

  it('uses the cycle word when a chip is on', () => {
    const on = {
      account: 'unique' as const,
      date: 'received' as const,
      time: 'none' as const,
      amount: 'missing' as const,
    };
    expect(smsInboxParseFilterChipLabel('account', on)).toBe('Single');
    expect(smsInboxParseFilterChipLabel('date', on)).toBe('Arrived');
    expect(smsInboxParseFilterChipLabel('time', on)).toBe('No');
    expect(smsInboxParseFilterChipLabel('amount', on)).toBe('No');
  });
});

describe('buildSmsInboxParseFilterChips', () => {
  it('builds four chips with no per-chip counts', () => {
    const chips = buildSmsInboxParseFilterChips({
      account: 'multiple',
      date: 'off',
      time: 'message',
      amount: 'off',
    });
    expect(chips.map((c) => c.key)).toEqual([
      'account',
      'date',
      'time',
      'amount',
    ]);
    expect(chips.map((c) => c.label)).toEqual([
      'Multi',
      'Date',
      'In message',
      'Amount',
    ]);
    expect(chips.map((c) => c.selected)).toEqual([true, false, true, false]);
  });

  it('names off vs on for talkback', () => {
    expect(
      smsInboxParseFilterChipAccessibilityLabel(
        'date',
        SMS_INBOX_PARSE_FILTERS_OFF,
      ),
    ).toBe('Date filter, off');
    expect(
      smsInboxParseFilterChipAccessibilityLabel('date', {
        ...SMS_INBOX_PARSE_FILTERS_OFF,
        date: 'message',
      }),
    ).toBe('Date filter, In message');
  });
});

describe('sms inbox match count chip', () => {
  it('uses the grouped count for talkback', () => {
    expect(smsInboxMatchCountAccessibilityLabel('12')).toBe('12 matching');
    expect(smsInboxMatchCountAccessibilityLabel('10,589')).toBe(
      '10,589 matching',
    );
  });
});
