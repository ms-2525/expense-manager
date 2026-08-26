/**
 * Bill trackers — statement / due calendar, not ledger accounts.
 * Discard: see ./README.md
 */

export {
  assertPaymentAmountMinor,
  assertTrackerWrite,
  BILL_TRACKER_SOURCE_FILTERS,
  BILL_TRACKER_SOURCE_LABEL,
  cycleBillTrackerSourceFilter,
  collectBillTrackerPaymentReminders,
  buildTrackerDetailCycles,
  billTrackerPaidVia,
  fullyPaidTickHint,
  isBillTrackerCyclePaid,
  isBillTrackerSourceFilter,
  ledgerDisplayNamesEqual,
  ledgerNameClashMessage,
  enteredPaymentSumMinor,
  mathsCoversStatement,
  paymentSumMinor,
  trackerCycleLastStatus,
  trackerCyclePaidFacts,
  trackerLastStatus,
  trackerStatementPair,
  type BillTracker,
  type BillTrackerCycle,
  type BillTrackerPaidVia,
  type BillTrackerPayment,
  type BillTrackerSourceFilter,
  type BillTrackerWriteInput,
  type TrackerDetailCyclePaint,
} from './domain';

export {
  BILL_TRACKER_NEW_PATH,
  BILL_TRACKER_SETTINGS_PATH,
  billTrackerCycleHref,
  billTrackerDetailHref,
  billTrackerEditHref,
  billTrackerNotesHref,
} from './routes';

export { BillTrackerForm } from './ui/BillTrackerForm';
export { BillTrackerCycleLog } from './ui/BillTrackerCycleLog';
export { BillTrackerSourceCycle } from './ui/BillTrackerSourceCycle';
export {
  BILL_TRACKER_HUB_CORNER_RIBBON,
  BILL_TRACKER_HUB_NAME_BADGE,
  BILL_TRACKER_HUB_PICKER_ACCENT,
  billTrackerHubCardPaint,
  billTrackerHubPickerOption,
  type BillTrackerHubCardPaint,
} from './ui/hubPaint';
export {
  billTrackerSourceShowsAccounts,
  billTrackerSourceShowsTrackers,
  cardsHubFilterEmptyCopy,
  cardsHubPaintGate,
  filterTrackerTilesByPaymentStatus,
  pickHubItemsById,
  resolveHubPickerId,
} from './ui/cardsHubSelect';
export {
  fullyPaidViaA11y,
  fullyPaidViaCompactLabel,
  fullyPaidViaPills,
} from './ui/paidViaPaint';
export { useBillTrackerCycle } from './ui/useBillTrackerCycle';
export { useBillTrackerDetail } from './ui/useBillTrackerDetail';
export { useBillTrackerNotesEntry } from './ui/useBillTrackerNotesEntry';
export { useBillTrackersHub } from './ui/useBillTrackersHub';

export {
  BILL_TRACKER_TABLES,
  getBillTrackerCreateStatements,
} from './storage/tables';

export {
  addCyclePayment,
  countBillTrackers,
  createBillTracker,
  deleteBillTracker,
  deleteCyclePayment,
  ensureLastClosedCycle,
  getBillTracker,
  getBillTrackerCycleByClose,
  listBillTrackerCycles,
  listBillTrackers,
  loadBillTrackerHubRows,
  setCyclePaidTick,
  setCycleStatementAmount,
  updateBillTracker,
  updateCyclePayment,
  type BillTrackerHubRow,
} from './storage/store';

export { assertLedgerNameAvailable, findLedgerNameClash } from './storage/nameClash';

export {
  billTrackerNoteHasContent,
  deleteBillTrackerNoteForTracker,
  getBillTrackerNote,
  listAllBillTrackerNotes,
  listAllBillTrackerNoteAttachments,
  listAttachmentsForBillTrackerNote,
  listBillTrackerNoteAttachmentLabels,
  saveBillTrackerNoteBody,
  updateBillTrackerNoteAttachmentOriginalFilename,
} from './storage/notes';
export { commitBillTrackerNoteAttachmentDraft } from './storage/commitNoteDraft';
