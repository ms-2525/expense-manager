import { attachmentAggregates } from '../aggregates';

describe('attachmentAggregates', () => {
  it('counts all rows; missing bytes contribute 0 to total size', () => {
    expect(
      attachmentAggregates([
        { byteSize: 100, bytesPresent: true },
        { byteSize: 999, bytesPresent: false },
        { byteSize: 50, bytesPresent: true },
      ]),
    ).toEqual({
      count: 3,
      transactionFileCount: 0,
      foundCount: 2,
      notFoundCount: 1,
      transactionCount: 0,
      foundTransactionCount: 0,
      notFoundTransactionCount: 0,
      totalBytes: 150,
    });
  });

  it('splits linked / found / not found and unique transactions', () => {
    expect(
      attachmentAggregates([
        {
          byteSize: 10,
          bytesPresent: true,
          parentKind: 'transaction',
          parentId: 'tx-1',
        },
        {
          byteSize: 20,
          bytesPresent: false,
          parentKind: 'transaction',
          parentId: 'tx-1',
        },
        {
          byteSize: 30,
          bytesPresent: true,
          parentKind: 'transaction',
          parentId: 'tx-2',
        },
        {
          byteSize: 40,
          bytesPresent: false,
          parentKind: 'account_note',
          parentId: 'note-1',
        },
      ]),
    ).toEqual({
      count: 4,
      transactionFileCount: 3,
      foundCount: 2,
      notFoundCount: 2,
      transactionCount: 2,
      foundTransactionCount: 2,
      notFoundTransactionCount: 1,
      totalBytes: 40,
    });
  });

  it('ignores transaction files with no parent id in the unique txn count', () => {
    expect(
      attachmentAggregates([
        {
          byteSize: 10,
          bytesPresent: true,
          parentKind: 'transaction',
          parentId: null,
        },
      ]).transactionCount,
    ).toBe(0);
  });
});
