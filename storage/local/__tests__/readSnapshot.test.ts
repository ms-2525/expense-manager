import {
  resetDbWriteChain,
  runDbReadSnapshot,
} from '../dbWrite';

function fakeDb() {
  let inTxn = false;
  const execAsync = jest.fn(async (sql: string) => {
    if (sql === 'BEGIN IMMEDIATE') inTxn = true;
    if (sql === 'COMMIT' || sql === 'ROLLBACK') inTxn = false;
  });
  return {
    db: {
      isInTransactionSync: () => inTxn,
      execAsync,
    } as unknown as Parameters<typeof runDbReadSnapshot>[0],
    execAsync,
  };
}

describe('runDbReadSnapshot', () => {
  beforeEach(() => {
    resetDbWriteChain();
  });

  it('reuses one transaction for nested reads', async () => {
    const { db, execAsync } = fakeDb();
    const result = await runDbReadSnapshot(db, async () => {
      const inner = await runDbReadSnapshot(db, async () => 'inner');
      return `outer:${inner}`;
    });
    expect(result).toBe('outer:inner');
    expect(execAsync.mock.calls.map(([sql]) => sql)).toEqual([
      'BEGIN IMMEDIATE',
      'COMMIT',
    ]);
  });

  it('rolls back and rethrows when the read task fails', async () => {
    const { db, execAsync } = fakeDb();
    await expect(
      runDbReadSnapshot(db, async () => {
        throw new Error('read failed');
      }),
    ).rejects.toThrow('read failed');
    expect(execAsync.mock.calls.map(([sql]) => sql)).toEqual([
      'BEGIN IMMEDIATE',
      'ROLLBACK',
    ]);
  });
});
