/**
 * Remarks · payment mode · payee · tags group.
 * Extract-only from TransactionForm (R4).
 */

import type { PayeeMatchHit } from '@/features/smsPayeeAliases/domain';
import { SmsPayeeMatchPills } from '@/features/smsPayeeAliases/ui/SmsPayeeMatchPills';
import { MultiSelectPillRow } from '@/ui/components/MultiSelectPillRow';
import { RemarksField } from '@/ui/components/RemarksField';
import { SelectField, type SelectOption } from '@/ui/components/SelectField';
import {
  TransactionFieldGroup,
  remarksFieldGroupStyle,
} from '@/ui/components/transactionFormChrome';

type FlowAccent = { solid: string; soft: string };

type Props = {
  remarks: string;
  /** Bump from guided add to focus notes and open the keyboard. */
  remarksFocusRequestId?: number;
  accountId: string | null;
  categoryId: string | null;
  isTransfer: boolean;
  saving: boolean;
  paymentModeId: string | null;
  payeeId: string | null;
  tagIds: string[];
  modeOptions: SelectOption[];
  payeeOptions: SelectOption[];
  tagOptions: { value: string; label: string }[];
  payeeFieldLabel: string;
  flow: FlowAccent;
  onRemarksChange: (remarks: string) => void;
  onPaymentModeChange: (paymentModeId: string | null) => void;
  onPayeeChange: (payeeId: string | null) => void;
  onTagsChange: (tagIds: string[]) => void;
  onManagePaymentModes: () => void;
  onManagePayees: () => void;
  onManageTags: () => void;
  payeeMatchHits?: readonly PayeeMatchHit[];
  onPayeeMatchPick?: (payeeId: string) => void;
};

export function TransactionFormSecondaryFields({
  remarks,
  remarksFocusRequestId,
  accountId,
  categoryId,
  isTransfer,
  saving,
  paymentModeId,
  payeeId,
  tagIds,
  modeOptions,
  payeeOptions,
  tagOptions,
  payeeFieldLabel,
  flow,
  onRemarksChange,
  onPaymentModeChange,
  onPayeeChange,
  onTagsChange,
  onManagePaymentModes,
  onManagePayees,
  onManageTags,
  payeeMatchHits,
  onPayeeMatchPick,
}: Props) {
  return (
    <>
      <TransactionFieldGroup style={remarksFieldGroupStyle}>
        <RemarksField
          label="Remarks"
          value={remarks}
          onChangeText={onRemarksChange}
          accountId={accountId}
          categoryId={isTransfer ? null : categoryId}
          placeholder="Notes…"
          editable={!saving}
          focusRequestId={remarksFocusRequestId}
          containerStyle={{ marginBottom: 0 }}
        />
      </TransactionFieldGroup>

      <TransactionFieldGroup>
        <SelectField
          label="Payment mode"
          dense
          wrapValue
          options={modeOptions}
          value={paymentModeId}
          onChange={onPaymentModeChange}
          allowNone
          noneLabel="None"
          sheetTitle="Payment mode"
          disabled={saving}
          searchThreshold={6}
          onGearPress={onManagePaymentModes}
          gearAccessibilityLabel="Manage payment modes"
        />
        <SelectField
          label={payeeFieldLabel}
          dense
          wrapValue
          options={payeeOptions}
          value={payeeId}
          onChange={onPayeeChange}
          allowNone
          noneLabel="None"
          sheetTitle="Payee"
          disabled={saving}
          searchThreshold={6}
          onGearPress={onManagePayees}
          gearAccessibilityLabel="Manage payees"
        />
        {payeeMatchHits && onPayeeMatchPick ? (
          <SmsPayeeMatchPills
            hits={payeeMatchHits}
            onPick={onPayeeMatchPick}
          />
        ) : null}
        <MultiSelectPillRow
          label="Tags"
          presentation="chips"
          dense
          options={tagOptions}
          values={tagIds}
          onChange={onTagsChange}
          disabled={saving}
          sheetTitle="Tags"
          chooseLabel="Choose tags"
          accentColor={flow.solid}
          accentSoft={flow.soft}
          onGearPress={onManageTags}
          gearAccessibilityLabel="Manage tags"
        />
      </TransactionFieldGroup>
    </>
  );
}
