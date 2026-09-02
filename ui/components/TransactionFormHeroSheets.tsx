/**
 * Hidden sheet hosts for hero cells + guided type picker.
 * Extract-only from TransactionForm (R4) — Fabric-safe outside hero press targets.
 */

import { View } from 'react-native';

import type {
  DateDisplayFormat,
  TimeDisplayFormat,
} from '@/domain/dates';
import type { TransactionType } from '@/storage/local';
import { DateField } from '@/ui/components/DateField';
import { SelectField, type SelectOption } from '@/ui/components/SelectField';
import { TimeField } from '@/ui/components/TimeField';
import { TYPE_OPTIONS } from '@/ui/components/transactionFormOptionLabels';
import { transactionFormLayoutStyles as styles } from '@/ui/components/transactionFormLayoutStyles';
import { colors, moneyFlow } from '@/ui/theme/tokens';

/** Type picker: same moneyFlow chrome as form chips (idle + selected). */
const TYPE_SELECT_OPTIONS: SelectOption[] = TYPE_OPTIONS.map((o) => {
  const flow =
    o.key === 'income'
      ? moneyFlow.income
      : o.key === 'expense'
        ? moneyFlow.expense
        : moneyFlow.transfer;
  return {
    value: o.key,
    label: o.label,
    rowAccent: {
      solid: flow.solid,
      soft: flow.soft,
      border: flow.border,
      idleBackground: colors.background,
    },
  };
});

type FlowAccent = { solid: string; soft: string };

type Props = {
  type: TransactionType;
  isTransfer: boolean;
  saving: boolean;
  flow: FlowAccent;
  dateDisplayFormat: DateDisplayFormat;
  timeDisplayFormat: TimeDisplayFormat;
  transactionDate: string;
  transactionTime: string | null;
  accountId: string | null;
  transferToAccountId: string | null;
  accountOptions: SelectOption[];
  transferToOptions: SelectOption[];
  typeOpenRequestId: number;
  dateOpenRequestId: number;
  timeOpenRequestId: number;
  accountOpenRequestId: number;
  transferToOpenRequestId: number;
  onTypeChange: (type: TransactionType) => void;
  onTypeDismiss: () => void;
  onDateChange: (transactionDate: string) => void;
  onDateDismiss: () => void;
  onTimeChange: (transactionTime: string | null) => void;
  onTimeDismiss: () => void;
  onAccountChange: (accountId: string | null) => void;
  onAccountDismiss: () => void;
  onAccountGearPress?: () => void;
  onTransferToChange: (transferToAccountId: string | null) => void;
  onTransferToDismiss: () => void;
};

export function TransactionFormHeroSheets({
  type,
  isTransfer,
  saving,
  flow,
  dateDisplayFormat,
  timeDisplayFormat,
  transactionDate,
  transactionTime,
  accountId,
  transferToAccountId,
  accountOptions,
  transferToOptions,
  typeOpenRequestId,
  dateOpenRequestId,
  timeOpenRequestId,
  accountOpenRequestId,
  transferToOpenRequestId,
  onTypeChange,
  onTypeDismiss,
  onDateChange,
  onDateDismiss,
  onTimeChange,
  onTimeDismiss,
  onAccountChange,
  onAccountDismiss,
  onAccountGearPress,
  onTransferToChange,
  onTransferToDismiss,
}: Props) {
  return (
    <View style={styles.hiddenHost} pointerEvents="none">
      <SelectField
        label="Type"
        hideClosedField
        openRequestId={typeOpenRequestId}
        options={TYPE_SELECT_OPTIONS}
        value={type}
        onChange={(next) => {
          if (next == null) return;
          onTypeChange(next as TransactionType);
        }}
        onDismissWithoutSelection={onTypeDismiss}
        placeholder="Type"
        sheetTitle="What do you want to add?"
        disabled={saving}
        searchThreshold={99}
        sheetCardStyle={{ backgroundColor: colors.background }}
      />
      <DateField
        label="Date"
        required
        hideClosedField
        openRequestId={dateOpenRequestId}
        valueIso={transactionDate}
        dateDisplayFormat={dateDisplayFormat}
        accentColor={flow.solid}
        accentSoft={flow.soft}
        editable={!saving}
        onChangeIso={onDateChange}
        onDismissWithoutSelection={onDateDismiss}
      />
      <TimeField
        label="Time"
        hideClosedField
        openRequestId={timeOpenRequestId}
        valueHm={transactionTime}
        timeDisplayFormat={timeDisplayFormat}
        accentColor={flow.solid}
        accentSoft={flow.soft}
        editable={!saving}
        onChangeHm={onTimeChange}
        onDismissWithoutSelection={onTimeDismiss}
      />
      <SelectField
        label={isTransfer ? 'From account' : 'Account'}
        hideClosedField
        openRequestId={accountOpenRequestId}
        options={accountOptions}
        value={accountId}
        onChange={onAccountChange}
        onDismissWithoutSelection={onAccountDismiss}
        placeholder={isTransfer ? 'From account' : 'Select account'}
        sheetTitle={isTransfer ? 'From account' : 'Choose account'}
        disabled={saving}
        searchThreshold={6}
        onGearPress={onAccountGearPress}
        gearAccessibilityLabel="Manage accounts"
      />
      <SelectField
        label="To account"
        hideClosedField
        openRequestId={transferToOpenRequestId}
        options={transferToOptions}
        value={transferToAccountId}
        onChange={onTransferToChange}
        onDismissWithoutSelection={onTransferToDismiss}
        placeholder="To account"
        sheetTitle="To account"
        disabled={saving}
        searchThreshold={6}
      />
    </View>
  );
}
