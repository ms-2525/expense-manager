/**
 * Full backup / restore public seams (ticket 15).
 */

export { buildBackupFileName, BACKUP_FILE_EXT, BACKUP_FILE_PREFIX } from './backupFileName';
export {
  cacheBackupFileUri,
  readBackupFile,
  writeBackupFile,
} from './backupIo';
export { commitRestore, type CommitRestoreResult } from './commitRestore';
export { clearAttachmentFilesAfterRestore } from './clearAttachmentFiles';
export { parseBackupFile, validateBackupForRestore } from './parseBackup';
export {
  applyProfileExclusions,
  remapTablesToUserId,
  resolveBackupUserId,
} from './remap';
export {
  buildBackupSummary,
  loadBackupTables,
  serializeBackup,
  stringifyBackup,
} from './serializeBackup';
export {
  buildBackupSummaryFromFile,
  computeCountsFromTables,
  formatAttachmentBytes,
} from './summary';
export {
  DELETE_ORDER,
  INSERT_ORDER,
  RESTORE_COLUMN_DEFAULTS,
  TABLE_COLUMNS,
} from './tableColumns';
export {
  BACKUP_TABLE_KEYS,
  FULL_BACKUP_FORMAT_VERSION,
  type BackupMasterCounts,
  type BackupTableKey,
  type BackupTableRows,
  type BackupTransactionCounts,
  type FullBackupCounts,
  type FullBackupFileV1,
  type ParseBackupResult,
  type ValidateBackupResult,
} from './types';
