import { deleteBillTracker } from '../storage/store';
import { purgeAttachmentBytesByKeys } from '@/storage/local/attachments';
import type { AppDatabase } from '@/storage/local/dbWrite';

jest.mock('@/storage/local/attachments', () => ({
  purgeAttachmentBytesByKeys: jest.fn(async () => undefined),
}));

jest.mock('@/storage/local/paintInvalidation', () => ({
  notifyBillTrackerBooksChanged: jest.fn(),
}));

jest.mock('@/storage/local/dbWrite', () => ({
  runDbWrite: jest.fn((task: () => Promise<unknown>) => task()),
  withDbTransaction: jest.fn(
    async (_db: unknown, task: () => Promise<void>) => task(),
  ),
}));

describe('deleteBillTracker', () => {
  it('purges note photo files after SQLite delete succeeds', async () => {
    const getAllAsync = jest.fn(async () => [
      { storage_key: 'attachments/note-a' },
    ]);
    const runAsync = jest.fn(async () => ({ changes: 1 }));
    const db = {
      getFirstAsync: jest.fn(async () => ({
        id: 'tr-1',
        user_id: 'user-1',
        name: 'Rent',
        icon: null,
        billing_cycle_day: 1,
        payment_grace_days: 0,
        sort_order: 0,
        created_at: 't',
        updated_at: 't',
      })),
      getAllAsync,
      runAsync,
    } as unknown as AppDatabase;

    await deleteBillTracker(db, 'user-1', 'tr-1');

    expect(getAllAsync).toHaveBeenCalled();
    expect(runAsync).toHaveBeenCalled();
    const deleteCall = runAsync.mock.calls.find((c) =>
      String(c.at(0)).includes('DELETE FROM bill_trackers'),
    );
    expect(deleteCall).toBeTruthy();
    expect(purgeAttachmentBytesByKeys).toHaveBeenCalledWith([
      'attachments/note-a',
    ]);
  });
});
