import {
  buildGuidedEntrySnapshot,
  initialGuidedPickFlags,
  nextGuidedEntryStep,
  resolveGuidedEntryMode,
} from '../transactionGuidedEntry';

const base = {
  type: 'expense' as const,
  accountId: null as string | null,
  transferToAccountId: null as string | null,
  amount: '',
  categoryId: null as string | null,
  subcategoryId: null as string | null,
  categoryHasSubs: false,
  typeNeedsPick: true,
  dateNeedsPick: true,
  timeNeedsPick: true,
};

describe('nextGuidedEntryStep', () => {
  it('starts with type when blank add needs a type pick', () => {
    expect(nextGuidedEntryStep(base)).toBe('type');
  });

  it('skips type when already confirmed (SMS / after pick)', () => {
    expect(
      nextGuidedEntryStep({ ...base, typeNeedsPick: false }),
    ).toBe('account');
  });

  it('skips account when prefilled (ledger +)', () => {
    expect(
      nextGuidedEntryStep({
        ...base,
        typeNeedsPick: false,
        accountId: 'a1',
      }),
    ).toBe('amount');
  });

  it('income/expense: amount → date → time → category → subcategory → remarks', () => {
    expect(
      nextGuidedEntryStep({
        ...base,
        typeNeedsPick: false,
        accountId: 'a1',
        amount: '100',
      }),
    ).toBe('date');

    expect(
      nextGuidedEntryStep({
        ...base,
        typeNeedsPick: false,
        accountId: 'a1',
        amount: '100',
        dateNeedsPick: false,
      }),
    ).toBe('time');

    expect(
      nextGuidedEntryStep({
        ...base,
        typeNeedsPick: false,
        accountId: 'a1',
        amount: '100',
        dateNeedsPick: false,
        timeNeedsPick: false,
      }),
    ).toBe('category');

    expect(
      nextGuidedEntryStep({
        ...base,
        typeNeedsPick: false,
        accountId: 'a1',
        amount: '100',
        dateNeedsPick: false,
        timeNeedsPick: false,
        categoryId: 'c1',
        categoryHasSubs: true,
      }),
    ).toBe('subcategory');

    expect(
      nextGuidedEntryStep({
        ...base,
        typeNeedsPick: false,
        accountId: 'a1',
        amount: '100',
        dateNeedsPick: false,
        timeNeedsPick: false,
        categoryId: 'c1',
        categoryHasSubs: false,
      }),
    ).toBe('remarks');

    expect(
      nextGuidedEntryStep({
        ...base,
        typeNeedsPick: false,
        accountId: 'a1',
        amount: '100',
        dateNeedsPick: false,
        timeNeedsPick: false,
        categoryId: 'c1',
        subcategoryId: 's1',
        categoryHasSubs: true,
      }),
    ).toBe('remarks');
  });

  it('transfer: from → to → amount → date → time → remarks (no category)', () => {
    expect(
      nextGuidedEntryStep({
        ...base,
        type: 'transfer',
        typeNeedsPick: false,
      }),
    ).toBe('account');

    expect(
      nextGuidedEntryStep({
        ...base,
        type: 'transfer',
        typeNeedsPick: false,
        accountId: 'from',
      }),
    ).toBe('transferTo');

    expect(
      nextGuidedEntryStep({
        ...base,
        type: 'transfer',
        typeNeedsPick: false,
        accountId: 'from',
        transferToAccountId: 'to',
      }),
    ).toBe('amount');

    expect(
      nextGuidedEntryStep({
        ...base,
        type: 'transfer',
        typeNeedsPick: false,
        accountId: 'from',
        transferToAccountId: 'to',
        amount: '50',
      }),
    ).toBe('date');

    expect(
      nextGuidedEntryStep({
        ...base,
        type: 'transfer',
        typeNeedsPick: false,
        accountId: 'from',
        transferToAccountId: 'to',
        amount: '50',
        dateNeedsPick: false,
      }),
    ).toBe('time');

    expect(
      nextGuidedEntryStep({
        ...base,
        type: 'transfer',
        typeNeedsPick: false,
        accountId: 'from',
        transferToAccountId: 'to',
        amount: '50',
        dateNeedsPick: false,
        timeNeedsPick: false,
      }),
    ).toBe('remarks');
  });

  it('whitespace-only amount still needs the amount sheet', () => {
    expect(
      nextGuidedEntryStep({
        ...base,
        typeNeedsPick: false,
        accountId: 'a1',
        amount: '   ',
      }),
    ).toBe('amount');
  });

  it('Time Clear (timeNeedsPick false) continues to category', () => {
    expect(
      nextGuidedEntryStep({
        ...base,
        typeNeedsPick: false,
        accountId: 'a1',
        amount: '100',
        dateNeedsPick: false,
        timeNeedsPick: false,
      }),
    ).toBe('category');
  });

  it('SMS path: skip filled amount/account/date/time → category', () => {
    expect(
      nextGuidedEntryStep({
        ...base,
        ...initialGuidedPickFlags('sms'),
        accountId: 'a1',
        amount: '999',
      }),
    ).toBe('category');
  });

  it('SMS path: missing amount only → amount then category (date/time already from SMS)', () => {
    expect(
      nextGuidedEntryStep({
        ...base,
        ...initialGuidedPickFlags('sms'),
        accountId: 'a1',
        amount: '',
      }),
    ).toBe('amount');

    expect(
      nextGuidedEntryStep({
        ...base,
        ...initialGuidedPickFlags('sms'),
        accountId: 'a1',
        amount: '50',
      }),
    ).toBe('category');
  });

  it('SMS transfer: skip date/time after amount → remarks', () => {
    expect(
      nextGuidedEntryStep({
        ...base,
        ...initialGuidedPickFlags('sms'),
        type: 'transfer',
        accountId: 'from',
        transferToAccountId: 'to',
        amount: '50',
      }),
    ).toBe('remarks');
  });
});

describe('buildGuidedEntrySnapshot', () => {
  it('merges fields, flags, and overrides', () => {
    expect(
      buildGuidedEntrySnapshot(
        {
          type: 'expense',
          accountId: 'a1',
          transferToAccountId: null,
          amount: '',
          categoryId: null,
          subcategoryId: null,
        },
        true,
        false,
        { amount: '10', typeNeedsPick: false },
      ),
    ).toEqual({
      type: 'expense',
      accountId: 'a1',
      transferToAccountId: null,
      amount: '10',
      categoryId: null,
      subcategoryId: null,
      categoryHasSubs: false,
      typeNeedsPick: false,
      dateNeedsPick: true,
      timeNeedsPick: true,
    });
  });
});

describe('initialGuidedPickFlags', () => {
  it('blank add still needs type, date, and time picks', () => {
    expect(initialGuidedPickFlags('blank')).toEqual({
      typeNeedsPick: true,
      dateNeedsPick: true,
      timeNeedsPick: true,
    });
  });

  it('SMS add skips type, date, and time (timestamp already on the SMS)', () => {
    expect(initialGuidedPickFlags('sms')).toEqual({
      typeNeedsPick: false,
      dateNeedsPick: false,
      timeNeedsPick: false,
    });
  });
});

describe('resolveGuidedEntryMode', () => {
  it('returns sms for SMS add', () => {
    expect(
      resolveGuidedEntryMode({
        isSmsAdd: true,
        isCopy: false,
        isCatchUpEdit: false,
        hasLinkedTo: false,
      }),
    ).toBe('sms');
  });

  it('returns blank for plain new', () => {
    expect(
      resolveGuidedEntryMode({
        isSmsAdd: false,
        isCopy: false,
        isCatchUpEdit: false,
        hasLinkedTo: false,
      }),
    ).toBe('blank');
  });

  it('returns null for copy, catch-up, and refund-link', () => {
    expect(
      resolveGuidedEntryMode({
        isSmsAdd: false,
        isCopy: true,
        isCatchUpEdit: false,
        hasLinkedTo: false,
      }),
    ).toBeNull();
    expect(
      resolveGuidedEntryMode({
        isSmsAdd: false,
        isCopy: false,
        isCatchUpEdit: true,
        hasLinkedTo: false,
      }),
    ).toBeNull();
    expect(
      resolveGuidedEntryMode({
        isSmsAdd: false,
        isCopy: false,
        isCatchUpEdit: false,
        hasLinkedTo: true,
      }),
    ).toBeNull();
  });

  it('prefers sms over other flags', () => {
    expect(
      resolveGuidedEntryMode({
        isSmsAdd: true,
        isCopy: true,
        isCatchUpEdit: true,
        hasLinkedTo: true,
      }),
    ).toBe('sms');
  });
});
