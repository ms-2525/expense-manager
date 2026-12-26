import {
  catchUpBatchConfirmCopy,
  catchUpClearedEmptyCopy,
  catchUpRowCancelCopy,
} from '@/ui/recurring/catchUpBatchCopy';

describe('catchUpBatchConfirmCopy', () => {
  it('puts pending + template counts in details for Accept all', () => {
    const copy = catchUpBatchConfirmCopy('accept', 3, 2);
    expect(copy.title).toBe('Accept all pending items?');
    expect(copy.confirmLabel).toBe('Accept all');
    expect(copy.confirmDestructive).toBe(false);
    expect(copy.details).toEqual([
      { label: 'Pending', value: '3' },
      { label: 'Templates', value: '2' },
    ]);
    expect(copy.message).toMatch(/ledger transaction/i);
    expect(copy.footnote).toMatch(/writes the ledger/i);
  });

  it('warns that Cancel all skips dates permanently', () => {
    const copy = catchUpBatchConfirmCopy('cancel', 1, 1);
    expect(copy.title).toBe('Cancel all pending items?');
    expect(copy.confirmLabel).toBe('Cancel all');
    expect(copy.confirmDestructive).toBe(true);
    expect(copy.details).toEqual([
      { label: 'Pending', value: '1' },
      { label: 'Templates', value: '1' },
    ]);
    expect(copy.message).toMatch(/skipped permanently/i);
    expect(copy.footnote).toMatch(/skip is saved/i);
  });
});

describe('catchUpClearedEmptyCopy', () => {
  it('keeps the neutral empty card when nothing was accepted here', () => {
    const copy = catchUpClearedEmptyCopy(0);
    expect(copy.icon).toBe('repeat-outline');
    expect(copy.title).toBe('Nothing pending');
  });

  it('shows the created count inline in singular and plural', () => {
    expect(catchUpClearedEmptyCopy(1).title).toBe(
      'Created 1 recurring transaction',
    );
    const many = catchUpClearedEmptyCopy(3);
    expect(many.title).toBe('Created 3 recurring transactions');
    expect(many.icon).toBe('checkmark-circle-outline');
    expect(many.actionLabel).toBe('Go back');
  });
});

describe('catchUpRowCancelCopy', () => {
  it('warns that a single skip will not return', () => {
    const copy = catchUpRowCancelCopy({
      dateLabel: '05-08-2026',
      templateName: 'Rent',
    });
    expect(copy.title).toBe('Skip this date?');
    expect(copy.message).toBe('Skip this date — it will not return.');
    expect(copy.confirmLabel).toBe('Skip');
    expect(copy.confirmDestructive).toBe(true);
    expect(copy.details).toEqual([
      { label: 'Date', value: '05-08-2026' },
      { label: 'Template', value: 'Rent' },
    ]);
  });
});
