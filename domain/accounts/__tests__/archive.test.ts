import {
  ARCHIVED_ACCOUNT_CLOSED_MESSAGE,
  EXCEL_ARCHIVED_ACCOUNT_MESSAGE,
  partitionAccountsByArchived,
  transactionTouchesArchivedAccount,
} from '../archive';

describe('partitionAccountsByArchived', () => {
  it('splits live and archived without mutating input', () => {
    const rows = [
      { id: 'a', isArchived: false },
      { id: 'b', isArchived: true },
      { id: 'c', isArchived: false },
    ];
    const split = partitionAccountsByArchived(rows);
    expect(split.active.map((a) => a.id)).toEqual(['a', 'c']);
    expect(split.archived.map((a) => a.id)).toEqual(['b']);
    expect(rows).toHaveLength(3);
  });
});

describe('transactionTouchesArchivedAccount', () => {
  it('is true when either side is archived', () => {
    expect(transactionTouchesArchivedAccount(false, false)).toBe(false);
    expect(transactionTouchesArchivedAccount(true, false)).toBe(true);
    expect(transactionTouchesArchivedAccount(false, true)).toBe(true);
  });
});

describe('ARCHIVED_ACCOUNT_CLOSED_MESSAGE', () => {
  it('tells the user to unarchive before writing', () => {
    expect(ARCHIVED_ACCOUNT_CLOSED_MESSAGE).toMatch(/unarchive/i);
  });
});

describe('EXCEL_ARCHIVED_ACCOUNT_MESSAGE', () => {
  it('tells the user to unarchive or use Full backup', () => {
    expect(EXCEL_ARCHIVED_ACCOUNT_MESSAGE).toMatch(/unarchive/i);
    expect(EXCEL_ARCHIVED_ACCOUNT_MESSAGE).toMatch(/Full backup/i);
  });
});
