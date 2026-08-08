import { listLinkParticipantIds } from '../linkParticipants';
import type { AppDatabase } from '../db';

describe('listLinkParticipantIds', () => {
  it('collects child and parent ids from linked rows', async () => {
    const rows = [
      { id: 'child-1', linked_transaction_id: 'parent-1' },
      { id: 'child-2', linked_transaction_id: 'parent-1' },
      { id: 'child-3', linked_transaction_id: 'parent-2' },
    ];
    const db = {
      getAllAsync: jest.fn(async () => rows),
    } as unknown as AppDatabase;

    const set = await listLinkParticipantIds(db, 'user-1');
    expect(db.getAllAsync).toHaveBeenCalledWith(
      expect.stringContaining('linked_transaction_id IS NOT NULL'),
      'user-1',
    );
    expect([...set].sort()).toEqual([
      'child-1',
      'child-2',
      'child-3',
      'parent-1',
      'parent-2',
    ]);
  });

  it('returns empty set when no links', async () => {
    const db = {
      getAllAsync: jest.fn(async () => []),
    } as unknown as AppDatabase;
    const set = await listLinkParticipantIds(db, 'user-1');
    expect(set.size).toBe(0);
  });
});
