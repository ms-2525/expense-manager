/**
 * Excel import / export public seams (ticket 09 + §14 masters).
 *
 * 1. validateImport / commitImport — transactions
 * 2. validateMastersImport / commitMastersImport — create-missing masters (+ Icon)
 * 3. buildExportWorkbook (+ optional masters sheets) / template
 */

export {
  IMPORT_HEADERS,
  MANDATORY_IMPORT_HEADERS,
  isMandatoryImportHeader,
  MAX_IMPORT_DATA_ROWS,
  EXPORT_HEADERS,
  joinExportList,
} from './headers';
export {
  MASTER_SHEET_NAMES,
  MASTER_SHEET_ACCOUNTS,
  MASTER_SHEET_ACCOUNT_TYPES,
  MASTER_SHEET_BILL_TRACKERS,
  MASTER_SHEET_RECURRING,
  MASTER_SHEET_BUDGETS,
  ACCOUNTS_HEADERS,
  ACCOUNT_TYPES_HEADERS,
  BILL_TRACKERS_HEADERS,
  RECURRING_HEADERS,
  BUDGETS_HEADERS,
  CATEGORIES_HEADERS,
  SUBCATEGORIES_HEADERS,
  NAMED_ICON_MASTER_HEADERS,
  PAYEES_EXPORT_HEADERS,
  TAGS_HEADERS,
  CASHBACK_RATES_HEADERS,
  MAX_MASTER_SHEET_ROWS,
} from './masterHeaders';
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
export { parseImportDateCell } from './parseImportDate';
export { parseImportTimeCell } from './parseImportTime';
export {
  validateMastersImport,
  type MasterCreateCandidate,
  type MastersImportContext,
  type RawMasterSheet,
  type ValidateMastersImportOk,
  type ValidateMastersImportResult,
} from './validateMastersImport';
export {
  commitMastersImport,
  type CommitMastersImportResult,
} from './commitMastersImport';
export { buildTemplateWorkbook } from './templateWorkbook';
export {
  buildExportWorkbook,
  type ExportNameMaps,
  type BuildExportWorkbookOptions,
} from './exportWorkbook';
export {
  appendMasterSheets,
  emptyMasterExportPayload,
  masterTypeExportLabel,
  type MasterExportPayload,
} from './exportMasters';
export {
  rawSheetFromWorkbook,
  rawMasterSheetsFromWorkbook,
} from './parseWorkbook';
export {
  loadWorkbookFromUri,
  writeWorkbookToUri,
  cacheFileUri,
} from './workbookIo';
export {
  loadImportMasterContext,
  loadMastersImportContext,
} from './loadImportContext';
export { loadExportData, type LoadedExportData } from './loadExportData';
export { getImportCreateAllowance, freemiumBlocksImport } from './freemium';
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
