/**
 * Excel import / export public seams (ticket 09).
 *
 * 1. validateImport — headers, cap, Zod/domain, masters, freemium (no writes)
 * 2. commitImport — transactional insert, Excel Import status, new T-ids
 * 3. buildExportWorkbook + buildExportFileName — full backup share
 */

export { IMPORT_HEADERS, MAX_IMPORT_DATA_ROWS, EXPORT_HEADERS } from './headers';
export {
  buildExportFileName,
  buildTemplateFileName,
} from './exportFilename';
export {
  buildExportSummary,
  emptyTypeCounts,
  type ExportCountLine,
  type ExportAccountMeta,
} from './exportCounts';
export { validateImport, type RawImportSheet } from './validateImport';
export { commitImport } from './commitImport';
export { buildTemplateWorkbook } from './templateWorkbook';
export {
  buildExportWorkbook,
  type ExportNameMaps,
} from './exportWorkbook';
export { rawSheetFromWorkbook } from './parseWorkbook';
export {
  loadWorkbookFromUri,
  writeWorkbookToUri,
  cacheFileUri,
} from './workbookIo';
export { loadImportMasterContext } from './loadImportContext';
export { loadExportData, type LoadedExportData } from './loadExportData';
export { getImportCreateAllowance, freemiumBlocksImport } from './freemium';
export { parseImportDateCell } from './parseImportDate';
export type {
  CommitImportResult,
  ExportAccountCounts,
  ExportSummary,
  ImportMasterContext,
  ImportRowError,
  ImportTypeCounts,
  ValidateImportFail,
  ValidateImportOk,
  ValidateImportResult,
  ValidatedImportRow,
} from './types';
