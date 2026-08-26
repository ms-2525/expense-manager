import { attachmentParentHref } from '../attachmentParentHref';

describe('attachmentParentHref', () => {
  it('opens the transaction detail', () => {
    expect(attachmentParentHref('transaction', 'tx-abc')).toBe(
      '/transactions/tx-abc',
    );
  });

  it('opens the account notes doorway', () => {
    expect(attachmentParentHref('account_note', 'acc-hdfc')).toBe(
      '/accounts/acc-hdfc/notes',
    );
  });

  it('opens the bill tracker notes doorway', () => {
    expect(attachmentParentHref('bill_tracker_note', 'tr-1')).toBe(
      '/cards/trackers/tr-1/notes',
    );
  });
});
