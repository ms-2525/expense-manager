import * as FileSystem from 'expo-file-system/legacy';

import { readBackupFile } from '../backupIo';
import {
  BACKUP_TOO_LARGE_MESSAGE,
  MAX_BACKUP_FILE_BYTES,
} from '../types';

jest.mock('expo-file-system/legacy', () => ({
  cacheDirectory: 'file:///cache/',
  documentDirectory: 'file:///docs/',
  EncodingType: { UTF8: 'utf8' },
  getInfoAsync: jest.fn(),
  readAsStringAsync: jest.fn(),
  writeAsStringAsync: jest.fn(),
}));

const getInfoMock = FileSystem.getInfoAsync as jest.Mock;
const readMock = FileSystem.readAsStringAsync as jest.Mock;

describe('readBackupFile', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('reads a normal backup file', async () => {
    getInfoMock.mockResolvedValue({
      exists: true,
      isDirectory: false,
      size: 100,
    });
    readMock.mockResolvedValue('{"ok":true}');
    await expect(readBackupFile('file:///backup.embackup')).resolves.toBe(
      '{"ok":true}',
    );
  });

  it('rejects a file over the size cap before reading it', async () => {
    getInfoMock.mockResolvedValue({
      exists: true,
      isDirectory: false,
      size: MAX_BACKUP_FILE_BYTES + 1,
    });
    await expect(readBackupFile('file:///huge.embackup')).rejects.toThrow(
      BACKUP_TOO_LARGE_MESSAGE,
    );
    expect(readMock).not.toHaveBeenCalled();
  });

  it('still reads when file info is unavailable', async () => {
    getInfoMock.mockRejectedValue(new Error('no info'));
    readMock.mockResolvedValue('{}');
    await expect(readBackupFile('file:///backup.embackup')).resolves.toBe('{}');
  });
});
