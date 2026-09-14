/**
 * Cashback · link · attachments · SMS · reconciled groups.
 * Extract-only from TransactionForm (R4).
 */

import type { MutableRefObject } from 'react';

import type {
  DateDisplayFormat,
} from '@/domain/dates';
import type { AttachmentDraftItem } from '@/domain/attachments';
import type { AmountDisplayFormat } from '@/domain/money';
import {
  AttachmentFormSection,
} from '@/ui/attachments/AttachmentFormSection';
import { SelectField, type SelectOption } from '@/ui/components/SelectField';
import {
  TransactionFieldGroup,
  TransactionLinkCta,
  TransactionReconciledRow,
  TransactionSmsBlock,
} from '@/ui/components/transactionFormChrome';
import { TransactionLinkField } from '@/ui/components/TransactionLinkField';

type CashbackAccent = { text: string; color: string };

type Props = {
  isTransfer: boolean;
  saving: boolean;
  cashbackPercent: string;
  cashbackSelectOptions: SelectOption[];
  /** Closed Cashback % well (`5%*0.25`); sheet rows stay plain `5%`. */
  cashbackClosedValueLabel: string | null;
  cashbackAccent: CashbackAccent | undefined;
  showLinkCta: boolean;
  linkedTransactionId: string | null;
  linkedTransactionLabel: string | null;
  linkExcludeTransactionId: string | null;
  searchAccountIds: readonly string[];
  currencySymbol: string;
  dateDisplayFormat: DateDisplayFormat;
  amountDisplayFormat: AmountDisplayFormat;
  attachmentDraft: AttachmentDraftItem[];
  attachmentsCommittedRef: MutableRefObject<boolean>;
  attachedSmsBody: string | null;
  onRemoveSms?: () => void;
  isReconciled: boolean;
  onCashbackChange: (cashbackPercent: string) => void;
  onManageCashback: () => void;
  onOpenLinkSearch: () => void;
  onLinkChange: (id: string | null, label: string | null) => void;
  onOpenLinked?: () => void;
  onAttachmentDraftChange: (draft: AttachmentDraftItem[]) => void;
  onAttachmentError: (message: string) => void;
  onOpenAttachmentItem: (item: AttachmentDraftItem) => void;
  onReconciledChange: (isReconciled: boolean) => void;
};

export function TransactionFormMetaSection({
  isTransfer,
  saving,
  cashbackPercent,
  cashbackSelectOptions,
  cashbackClosedValueLabel,
  cashbackAccent,
  showLinkCta,
  linkedTransactionId,
  linkedTransactionLabel,
  linkExcludeTransactionId,
  searchAccountIds,
  currencySymbol,
  dateDisplayFormat,
  amountDisplayFormat,
  attachmentDraft,
  attachmentsCommittedRef,
  attachedSmsBody,
  onRemoveSms,
  isReconciled,
  onCashbackChange,
  onManageCashback,
  onOpenLinkSearch,
  onLinkChange,
  onOpenLinked,
  onAttachmentDraftChange,
  onAttachmentError,
  onOpenAttachmentItem,
  onReconciledChange,
}: Props) {
  return (
    <>
      <TransactionFieldGroup>
        {!isTransfer ? (
          <SelectField
            label="Cashback %"
            dense
            wrapValue
            options={cashbackSelectOptions}
            value={cashbackPercent.trim() ? cashbackPercent.trim() : null}
            onChange={(next) => onCashbackChange(next ?? '')}
            allowNone
            noneLabel="None"
            placeholder="None"
            sheetTitle="Cashback %"
            disabled={saving}
            searchThreshold={6}
            valueAccent={cashbackAccent}
            closedValueLabel={cashbackClosedValueLabel ?? undefined}
            onGearPress={onManageCashback}
            gearAccessibilityLabel="Manage cashback rates"
          />
        ) : null}

        {showLinkCta ? (
          <TransactionLinkCta
            onPress={onOpenLinkSearch}
            disabled={saving}
          />
        ) : (
          <TransactionLinkField
            dense
            linkedTransactionId={linkedTransactionId}
            linkedTransactionLabel={linkedTransactionLabel}
            onChange={onLinkChange}
            onOpenLinked={onOpenLinked}
            excludeTransactionId={linkExcludeTransactionId}
            searchAccountIds={searchAccountIds}
            disabled={saving}
            currencySymbol={currencySymbol}
            dateDisplayFormat={dateDisplayFormat}
            amountDisplayFormat={amountDisplayFormat}
          />
        )}

        <AttachmentFormSection
          dense
          draft={attachmentDraft}
          onChange={onAttachmentDraftChange}
          disabled={saving}
          onError={onAttachmentError}
          onOpenItem={onOpenAttachmentItem}
          committedRef={attachmentsCommittedRef}
        />
      </TransactionFieldGroup>

      {attachedSmsBody ? (
        <TransactionFieldGroup>
          <TransactionSmsBlock
            body={attachedSmsBody}
            showRemove={!!onRemoveSms}
            onRemove={onRemoveSms}
          />
        </TransactionFieldGroup>
      ) : null}

      <TransactionFieldGroup>
        <TransactionReconciledRow
          value={isReconciled}
          readOnly={saving}
          onChange={onReconciledChange}
        />
      </TransactionFieldGroup>
    </>
  );
}
