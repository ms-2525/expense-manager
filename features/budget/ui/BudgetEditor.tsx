import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { displayToMinor, minorToDisplay, type AmountDisplayFormat } from '@/domain/money';
import type { DateDisplayFormat } from '@/domain/dates';
import { AmountField } from '@/ui/components/AmountField';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { DateField } from '@/ui/components/DateField';
import { FormFooter } from '@/ui/components/formFooterStyles';
import { SelectField, type SelectOption } from '@/ui/components/SelectField';
import { UnsavedChangesDialog } from '@/ui/components/UnsavedChangesDialog';
import { WarningDialog } from '@/ui/components/WarningDialog';
import { useUnsavedLeaveGuard } from '@/ui/navigation/useUnsavedLeaveGuard';
import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';

import {
  BUDGET_GRAINS,
  buildBudgetBox,
  formatBudgetGrainLabel,
  isBudgetGrain,
  type BudgetFlow,
  type BudgetGrain,
} from '../domain';
import type { BudgetRow, BudgetWriteInput } from '../storage/store';

export type BudgetEditorTarget =
  | { mode: 'create'; flow: BudgetFlow }
  | { mode: 'create-sub'; parent: BudgetRow; flow: BudgetFlow }
  | { mode: 'edit'; row: BudgetRow; flow: BudgetFlow };

export function BudgetEditor({
  visible,
  target,
  categoryOptions,
  subcategoryOptions = [],
  fyStartMonth,
  amountFormat,
  dateFormat,
  currencySymbol,
  saving,
  onDismiss,
  onSave,
  onDelete,
}: {
  visible: boolean;
  target: BudgetEditorTarget | null;
  categoryOptions: SelectOption[];
  subcategoryOptions?: SelectOption[];
  fyStartMonth: number;
  amountFormat: AmountDisplayFormat;
  dateFormat: DateDisplayFormat;
  currencySymbol: string;
  saving: boolean;
  onDismiss: () => void;
  onSave: (input: BudgetWriteInput) => void;
  onDelete?: () => void;
}) {
  const seed = useMemo(() => seedFromTarget(target, fyStartMonth), [target, fyStartMonth]);
  const [categoryId, setCategoryId] = useState(seed.categoryId);
  const [subcategoryId, setSubcategoryId] = useState(seed.subcategoryId ?? '');
  const [grain, setGrain] = useState<BudgetGrain>(seed.grain);
  const [amountText, setAmountText] = useState(seed.amountText);
  const [startIso, setStartIso] = useState(seed.startIso);
  const [endIso, setEndIso] = useState(seed.endIso);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const snapshot = `${seed.categoryId}|${seed.subcategoryId}|${seed.grain}|${seed.amountText}|${seed.startIso}|${seed.endIso}`;
  const current = `${categoryId}|${subcategoryId}|${grain}|${amountText}|${startIso}|${endIso}`;
  const isDirty = visible && current !== snapshot;

  const leave = useUnsavedLeaveGuard({
    isDirty,
    interceptBeforeRemove: false,
  });

  const lockCategory = target?.mode === 'edit' || target?.mode === 'create-sub';
  const lockGrain = target?.mode === 'edit' || target?.mode === 'create-sub';
  const lockDates = target?.mode === 'create-sub';

  const grainOptions: SelectOption[] = BUDGET_GRAINS.map((g) => ({
    value: g,
    label: formatBudgetGrainLabel(g),
  }));

  function requestClose() {
    leave.requestLeave(onDismiss);
  }

  function handleGrain(next: string) {
    if (!isBudgetGrain(next) || lockGrain) return;
    setGrain(next);
    if (target?.mode === 'create') {
      setStartIso(buildBudgetBox(next, fyStartMonth, 0).startIso);
    }
  }

  function handleSave() {
    const subId = seed.parentBudgetId ? subcategoryId || null : null;
    let amountMinor = 0;
    try {
      amountMinor = displayToMinor(amountText);
    } catch {
      amountMinor = 0;
    }
    onSave({
      categoryId,
      subcategoryId: subId,
      parentBudgetId: seed.parentBudgetId,
      grain,
      amountMinor,
      startIso,
      endIso: endIso || null,
    });
  }

  if (!target) return null;

  return (
    <>
      <CenteredOverlay
        visible={visible}
        onDismiss={requestClose}
        footer={
          <FormFooter
            onCancel={requestClose}
            onSave={handleSave}
            onDelete={target.mode === 'edit' ? () => setConfirmDelete(true) : undefined}
            saving={saving}
          />
        }
      >
        <ScrollView keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>
            {target.mode === 'edit' ? 'Edit budget' : 'Add budget'}
          </Text>
          <SelectField
            label="Category"
            options={categoryOptions}
            value={categoryId}
            onChange={(value) => {
              if (value) setCategoryId(value);
            }}
            allowNone={false}
            disabled={lockCategory}
            sheetTitle="Category"
          />
          {seed.parentBudgetId ? (
            <SelectField
              label="Sub-category"
              options={subcategoryOptions}
              value={subcategoryId}
              onChange={(value) => {
                if (value) setSubcategoryId(value);
              }}
              allowNone={false}
              disabled={target.mode === 'edit'}
              sheetTitle="Sub-category"
            />
          ) : null}
          <SelectField
            label="Time box"
            options={grainOptions}
            value={grain}
            onChange={(value) => {
              if (value) handleGrain(value);
            }}
            allowNone={false}
            disabled={lockGrain}
            sheetTitle="Time box"
          />
          <AmountField
            label="Amount"
            value={amountText}
            onChangeValue={setAmountText}
            amountDisplayFormat={amountFormat}
            currencySymbol={currencySymbol}
            required
          />
          <DateField
            label="Start"
            valueIso={startIso}
            dateDisplayFormat={dateFormat}
            onChangeIso={setStartIso}
            required
            editable={!lockDates}
          />
          <DateField
            label="End (optional)"
            valueIso={endIso}
            dateDisplayFormat={dateFormat}
            onChangeIso={setEndIso}
            editable={!lockDates}
          />
          <View style={styles.pad} />
        </ScrollView>
      </CenteredOverlay>
      <UnsavedChangesDialog
        visible={leave.dialogVisible}
        onKeepEditing={leave.keepEditing}
        onDiscard={() => {
          leave.discardAndLeave();
          onDismiss();
        }}
      />
      <WarningDialog
        visible={confirmDelete}
        tone="danger"
        title="Delete this budget?"
        message={
          seed.parentBudgetId
            ? 'This sub-category slice will be removed from the leftover.'
            : 'Sub-category slices on this card will be deleted too.'
        }
        cancelLabel="Keep budget"
        confirmLabel="Delete budget"
        confirmDestructive
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          setConfirmDelete(false);
          onDelete?.();
        }}
      />
    </>
  );
}

function seedFromTarget(
  target: BudgetEditorTarget | null,
  fyStartMonth: number,
): {
  categoryId: string;
  grain: BudgetGrain;
  amountText: string;
  startIso: string;
  endIso: string;
  subcategoryId: string | null;
  parentBudgetId: string | null;
} {
  if (!target || target.mode === 'create') {
    return {
      categoryId: '',
      grain: 'month',
      amountText: '',
      startIso: buildBudgetBox('month', fyStartMonth, 0).startIso,
      endIso: '',
      subcategoryId: null,
      parentBudgetId: null,
    };
  }
  if (target.mode === 'edit') {
    const row = target.row;
    return {
      categoryId: row.categoryId,
      grain: row.grain,
      amountText: minorToDisplay(row.amountMinor),
      startIso: row.startIso,
      endIso: row.endIso ?? '',
      subcategoryId: row.subcategoryId,
      parentBudgetId: row.parentBudgetId,
    };
  }
  const parent = target.parent;
  return {
    categoryId: parent.categoryId,
    grain: parent.grain,
    amountText: '',
    startIso: parent.startIso,
    endIso: parent.endIso ?? '',
    subcategoryId: null,
    parentBudgetId: parent.id,
  };
}

const styles = StyleSheet.create({
  title: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.lg,
    color: colors.textPrimary,
    marginBottom: space[12],
  },
  pad: { height: space[12] },
});
