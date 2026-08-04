import {
  buildBackupSummaryFromFile,
  computeCountsFromTables,
  formatAttachmentBytes,
} from '../summary';
import type { FullBackupFileV1 } from '../types';

describe('computeCountsFromTables', () => {
  it('counts masters, I/E/T, and attachment bytes', () => {
    const counts = computeCountsFromTables({
      accounts: [{ id: 'a1' }, { id: 'a2' }],
      account_types: [{ name: 'Bank' }],
      categories: [{ id: 'c1' }],
      subcategories: [],
      payees: [],
      payment_modes: [],
      tags: [],
      cashback_rates: [],
      recurring_templates: [{ id: 'r1' }],
      transactions: [
        { type: 'expense' },
        { type: 'expense' },
        { type: 'income' },
        { type: 'transfer' },
      ],
      transaction_attachments: [
        { byte_size: 1024 },
        { byte_size: 2048 },
      ],
      account_note_attachments: [{ byte_size: 512 }],
    });
    expect(counts.masters.accounts).toBe(2);
    expect(counts.masters.accountTypes).toBe(1);
    expect(counts.masters.categories).toBe(1);
    expect(counts.masters.recurringTemplates).toBe(1);
    expect(counts.transactions).toEqual({
      income: 1,
      expense: 2,
      transfer: 1,
      total: 4,
    });
    expect(counts.attachments).toBe(3);
    expect(counts.attachmentsBytes).toBe(3584);
  });
});

describe('buildBackupSummaryFromFile', () => {
  it('prefers recomputed counts from tables for honesty', () => {
    const file: FullBackupFileV1 = {
      formatVersion: 1,
      schemaVersion: 16,
      exportedAt: '2026-08-02T10:00:00.000Z',
      counts: {
        masters: {
          accounts: 99,
          accountTypes: 0,
          categories: 0,
          subcategories: 0,
          payees: 0,
          paymentModes: 0,
          tags: 0,
          cashbackRates: 0,
          recurringTemplates: 0,
        },
        transactions: { income: 0, expense: 0, transfer: 0, total: 0 },
        attachments: 0,
        attachmentsBytes: 0,
      },
      tables: {
        accounts: [{ id: 'a1' }],
        transactions: [{ type: 'expense' }],
        transaction_attachments: [{ byte_size: 500 }],
      },
    };
    const summary = buildBackupSummaryFromFile(file);
    expect(summary.masters.accounts).toBe(1);
    expect(summary.transactions.expense).toBe(1);
    expect(summary.attachments).toBe(1);
    expect(summary.attachmentsBytes).toBe(500);
  });
});

describe('formatAttachmentBytes', () => {
  it('formats B / KB / MB', () => {
    expect(formatAttachmentBytes(0)).toBe('0 B');
    expect(formatAttachmentBytes(512)).toBe('512 B');
    expect(formatAttachmentBytes(1536)).toBe('1.5 KB');
    expect(formatAttachmentBytes(2 * 1024 * 1024)).toBe('2.0 MB');
  });
});
