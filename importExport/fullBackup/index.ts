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
export {
  refreshLiveChromeAfterRestore,
  type LiveChromeRefreshers,
} from './refreshLiveChromeAfterRestore';
export {
  clearAttachmentFilesAfterRestore,
  fullBackupAttachmentWipeFailCopy,
} from './clearAttachmentFiles';
export {
  assertBackupFileShape,
  parseBackupFile,
  validateBackupForRestore,
} from './parseBackup';
export {
  assertBackupReferentialIntegrity,
  findBackupIntegrityProblem,
  RESTORE_ACCOUNT_TYPE_MESSAGE,
  RESTORE_DUPLICATE_ATTACHMENT_MESSAGE,
  RESTORE_FOREIGN_USER_MESSAGE,
  RESTORE_MISSING_PROFILE_MESSAGE,
  RESTORE_ORPHAN_MESSAGE,
  RESTORE_UNSAFE_ATTACHMENT_MESSAGE,
} from './restoreIntegrity';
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
  liveFeatureWipeWarnings,
  formatAttachmentBytes,
} from './summary';
export {
  DELETE_ORDER,
  INSERT_ORDER,
  orderRowsForInsert,
  RESTORE_COLUMN_DEFAULTS,
  TABLE_COLUMNS,
} from './tableColumns';
export {
  BACKUP_TABLE_KEYS,
  BACKUP_TOO_LARGE_MESSAGE,
  FULL_BACKUP_FORMAT_VERSION,
  MAX_BACKUP_CELL_CHARS,
  MAX_BACKUP_FILE_BYTES,
  MAX_BACKUP_TABLE_ROWS,
  MIN_RESTORABLE_SCHEMA_VERSION,
  RESTORE_TOO_OLD_MESSAGE,
  type BackupMasterCounts,
  type BackupTableKey,
  type BackupTableRows,
  type BackupTransactionCounts,
  type FullBackupCounts,
  type FullBackupFileV1,
  type ParseBackupResult,
  type ValidateBackupResult,
} from './types';
