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
import type { MasterScope } from '@/domain/masters';
import type { CashbackSuggestPill } from '@/domain/transactions';
import type { Account } from '@/storage/local';
import {
  AttachmentFormSection,
} from '@/ui/attachments/AttachmentFormSection';
import { CASHBACK_APPLY_ICON } from '@/ui/analysis/cashbackPageIcons';
import { CashbackRatesReportOverlay } from '@/ui/components/CashbackRatesReportOverlay';
import { CashbackSuggestPills } from '@/ui/components/CashbackSuggestPills';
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
  cashbackSuggestPills?: readonly CashbackSuggestPill[];
  onCashbackSuggestPick?: (percentBp: number) => void;
  cashbackRatesAccount?: Account | null;
  cashbackRatesOpen?: boolean;
  onOpenCashbackRates?: () => void;
  onDismissCashbackRates?: () => void;
  categoryMasterScope?: MasterScope;
  payeeMasterScope?: MasterScope;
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
  cashbackSuggestPills,
  onCashbackSuggestPick,
  cashbackRatesAccount = null,
  cashbackRatesOpen = false,
  onOpenCashbackRates,
  onDismissCashbackRates,
  categoryMasterScope = 'global',
  payeeMasterScope = 'global',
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
          <>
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
              onLeadingPress={
                cashbackRatesAccount && onOpenCashbackRates
                  ? onOpenCashbackRates
                  : undefined
              }
              leadingIcon={CASHBACK_APPLY_ICON}
              leadingAccessibilityLabel="Open cashback rates report"
            />
            {cashbackSuggestPills && onCashbackSuggestPick ? (
              <CashbackSuggestPills
                pills={cashbackSuggestPills}
                onPick={onCashbackSuggestPick}
              />
            ) : null}
          </>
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

      {!isTransfer ? (
        <CashbackRatesReportOverlay
          visible={cashbackRatesOpen}
          onDismiss={onDismissCashbackRates ?? (() => undefined)}
          account={cashbackRatesAccount}
          dateDisplayFormat={dateDisplayFormat}
          categoryMasterScope={categoryMasterScope}
          payeeMasterScope={payeeMasterScope}
        />
      ) : null}
    </>
  );
}
