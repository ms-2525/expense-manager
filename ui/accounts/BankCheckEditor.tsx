/**
 * Add or edit one bank amount. The match / gap line comes from
 * `bankCheckEditorModel`. This view does not decide it.
 */

import { StyleSheet, Text, View } from 'react-native';

import type { BankCheckEditorModel } from '@/domain/bankCheck';
import { isoToLocalDate, type DateDisplayFormat } from '@/domain/dates';
import type { AmountDisplayFormat } from '@/domain/money';
import { AmountField } from '@/ui/components/AmountField';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { DateField } from '@/ui/components/DateField';
import { FieldLabel } from '@/ui/components/FieldLabel';
import { fieldStyles } from '@/ui/components/fieldStyles';
import { FormFooter } from '@/ui/components/formFooterStyles';
import { selectSheetStyles } from '@/ui/components/selectSheetStyles';
import { WarningDialog } from '@/ui/components/WarningDialog';
import { stockBalanceAmountDisplay } from '@/ui/presentation';
import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';

export function BankCheckEditor({
  visible,
  editing,
  dateIso,
  amountText,
  openingAsOfDate,
  dateDisplayFormat,
  amountDisplayFormat,
  currencySymbol,
  appBalanceMinor,
  model,
  saving,
  error,
  onChangeDate,
  onChangeAmount,
  onCancel,
  onSave,
  onDelete,
}: {
  visible: boolean;
  editing: boolean;
  dateIso: string;
  amountText: string;
  openingAsOfDate: string;
  dateDisplayFormat: DateDisplayFormat;
  amountDisplayFormat: AmountDisplayFormat;
  currencySymbol: string;
  /** This account's balance on the selected date. Null until that date is known. */
  appBalanceMinor: number | null;
  model: BankCheckEditorModel;
  saving: boolean;
  error: string | null;
  onChangeDate: (iso: string) => void;
  onChangeAmount: (value: string) => void;
  onCancel: () => void;
  onSave: () => Promise<void>;
  onDelete?: () => void;
}) {
  return (
    <CenteredOverlay
      visible={visible}
      onDismiss={() => {
        if (!saving) onCancel();
      }}
      bodyStyle={selectSheetStyles.sheet}
      footer={
        <FormFooter
          onCancel={onCancel}
          onDelete={onDelete}
          onSave={onSave}
          saving={saving}
          saveDisabled={model.saveDisabled || saving}
          cancelDisabled={saving}
          deleteDisabled={saving}
          safeArea={false}
        />
      }
    >
      <Text style={selectSheetStyles.sheetTitle}>
        {editing ? 'Edit bank check' : 'Add bank check'}
      </Text>
      <DateField
        label="Date"
        valueIso={dateIso}
        dateDisplayFormat={dateDisplayFormat}
        minimumDate={isoToLocalDate(openingAsOfDate)}
        onChangeIso={onChangeDate}
      />
      <AmountField
        label="Bank amount"
        value={amountText}
        amountDisplayFormat={amountDisplayFormat}
        currencySymbol={currencySymbol}
        signed
        valueColor={
          model.bankAmountMinor == null
            ? undefined
            : stockBalanceAmountDisplay(
                model.bankAmountMinor,
                currencySymbol,
                amountDisplayFormat,
              ).color
        }
        onChangeValue={onChangeAmount}
      />
      <AppBalanceField
        appBalanceMinor={appBalanceMinor}
        currencySymbol={currencySymbol}
        amountDisplayFormat={amountDisplayFormat}
      />
      {model.openingMessage ? (
        <Text style={styles.note}>{model.openingMessage}</Text>
      ) : null}
      {model.existingFigure ? (
        <ExistingFigureNote
          amountMinor={model.existingFigure.amountMinor}
          lead={model.existingFigure.lead}
          updateLine={model.existingFigure.updateLine}
          currencySymbol={currencySymbol}
          amountDisplayFormat={amountDisplayFormat}
        />
      ) : null}
      {model.previewLabel ? (
        <Text
          style={[
            styles.preview,
            {
              color:
                model.previewKind === 'match'
                  ? colors.moneyPositive
                  : colors.moneyNegative,
            },
          ]}
        >
          {model.previewLabel}
        </Text>
      ) : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </CenteredOverlay>
  );
}

export function BankCheckDeleteConfirm({
  visible,
  onCancel,
  onConfirm,
}: {
  visible: boolean;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
}) {
  return (
    <WarningDialog
      visible={visible}
      tone="danger"
      title="Delete this bank check?"
      message="This removes the bank figure for that day."
      confirmLabel="Delete"
      cancelLabel="Keep"
      confirmDestructive
      onCancel={onCancel}
      onConfirm={onConfirm}
    />
  );
}

function ExistingFigureNote({
  lead,
  amountMinor,
  updateLine,
  currencySymbol,
  amountDisplayFormat,
}: {
  lead: string;
  amountMinor: number;
  updateLine: string;
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
}) {
  const amount = stockBalanceAmountDisplay(
    amountMinor,
    currencySymbol,
    amountDisplayFormat,
  );
  return (
    <View style={styles.existingBlock}>
      <Text style={styles.existingLine}>
        {`${lead} `}
        <Text style={{ color: amount.color }}>{amount.text}</Text>
        .
      </Text>
      <Text style={styles.existingLine}>{updateLine}</Text>
    </View>
  );
}

function AppBalanceField({
  appBalanceMinor,
  currencySymbol,
  amountDisplayFormat,
}: {
  appBalanceMinor: number | null;
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
}) {
  const shown =
    appBalanceMinor == null
      ? null
      : stockBalanceAmountDisplay(
          appBalanceMinor,
          currencySymbol,
          amountDisplayFormat,
        );
  const text = shown?.text ?? '—';
  return (
    <View style={fieldStyles.wrap}>
      <FieldLabel label="App" />
      <View
        style={fieldStyles.shell}
        accessibilityRole="text"
        accessibilityLabel={shown ? `App: ${shown.text}` : 'App balance loading'}
      >
        <Text
          style={[
            fieldStyles.valueTextFlex,
            shown ? { color: shown.color } : styles.pending,
          ]}
          numberOfLines={1}
        >
          {text}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pending: {
    color: colors.textMuted,
  },
  note: {
    marginTop: space[8],
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
  existingBlock: {
    marginTop: space[8],
    gap: space[4],
  },
  existingLine: {
    textAlign: 'center',
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
  preview: {
    marginTop: space[12],
    textAlign: 'center',
    fontFamily: fonts.semibold,
    fontSize: fontSize.base,
  },
  error: {
    marginTop: space[8],
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.moneyNegative,
  },
});
