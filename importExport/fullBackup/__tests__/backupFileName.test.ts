import { buildBackupFileName } from '../backupFileName';

describe('buildBackupFileName', () => {
  it('uses WM$G-backup-YYYY-MM-DD_HH-MM.embackup (local 24h)', () => {
    const at = new Date(2026, 7, 2, 16, 45, 30); // Aug 2 2026 16:45 local
    expect(buildBackupFileName(at)).toBe(
      'WM$G-backup-2026-08-02_16-45.embackup',
    );
  });
});
