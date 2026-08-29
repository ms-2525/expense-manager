import { useMemo, useState } from 'react';
import { Text } from 'react-native';

import { minorToDisplay, type AmountDisplayFormat } from '@/domain/money';
import { isoToLocalDate, type DateDisplayFormat } from '@/domain/dates';
import { AmountField } from '@/ui/components/AmountField';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { DateField } from '@/ui/components/DateField';
import { FormFooter } from '@/ui/components/formFooterStyles';
import { SelectField, type SelectOption } from '@/ui/components/SelectField';
import { selectSheetStyles } from '@/ui/components/selectSheetStyles';
import { UnsavedChangesDialog } from '@/ui/components/UnsavedChangesDialog';
import { WarningDialog } from '@/ui/components/WarningDialog';
import { useUnsavedLeaveGuard } from '@/ui/navigation/useUnsavedLeaveGuard';

import {
  BUDGET_GRAINS,
  buildBudgetBox,
  formatBudgetGrainLabel,
  isBudgetGrain,
  type BudgetFlow,
  type BudgetGrain,
} from '../domain';
import type { BudgetRow, BudgetWriteInput } from '../storage/store';
import { budgetEditorAmountMinor } from './budgetEditorAmount';
import {
  budgetEditorDateLimits,
  budgetEditorEndIso,
} from './budgetEditorDateLimits';
import {
  budgetEditorSnapshot,
  isBudgetEditorDirty,
} from './budgetEditorDirty';

export type BudgetEditorTarget =
  | { mode: 'create'; flow: BudgetFlow }
  | { mode: 'create-sub'; parent: BudgetRow; flow: BudgetFlow }
  | { mode: 'edit'; row: BudgetRow; flow: BudgetFlow; parent?: BudgetRow | null };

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
  onSave: (input: BudgetWriteInput) => void | Promise<void>;
  onDelete?: () => void | Promise<void>;
}) {
  const seed = useMemo(() => seedFromTarget(target, fyStartMonth), [target, fyStartMonth]);
  const [categoryId, setCategoryId] = useState(seed.categoryId);
  const [subcategoryId, setSubcategoryId] = useState(seed.subcategoryId);
  const [grain, setGrain] = useState<BudgetGrain>(seed.grain);
  const [amountText, setAmountText] = useState(seed.amountText);
  const [startIso, setStartIso] = useState(seed.startIso);
  const [endIso, setEndIso] = useState(seed.endIso);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const isDirty =
    visible &&
    isBudgetEditorDirty(
      budgetEditorSnapshot({
        categoryId,
        subcategoryId,
        grain,
        amountText,
        startIso,
        endIso,
      }),
      budgetEditorSnapshot(seed),
    );

  const leave = useUnsavedLeaveGuard({
    isDirty,
    enabled: visible && !saving,
    interceptBeforeRemove: false,
  });

  const lockCategory = target?.mode === 'edit' || target?.mode === 'create-sub';
  const lockGrain = target?.mode === 'edit' || target?.mode === 'create-sub';
  const parentBounds =
    target?.mode === 'create-sub'
      ? target.parent
      : target?.mode === 'edit'
        ? (target.parent ?? null)
        : null;
  const dateLimits = budgetEditorDateLimits({
    parentStartIso: parentBounds?.startIso,
    parentEndIso: parentBounds?.endIso,
    startIso,
    endIso,
  });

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
    const amountMinor = budgetEditorAmountMinor(amountText, amountFormat);
    return onSave({
      categoryId,
      subcategoryId: subId,
      parentBudgetId: seed.parentBudgetId,
      grain,
      amountMinor,
      startIso,
      endIso: seed.parentBudgetId
        ? budgetEditorEndIso(endIso, parentBounds?.endIso)
        : endIso || null,
    });
  }

  if (!target) return null;

  return (
    <>
      <CenteredOverlay
        visible={visible}
        onDismiss={requestClose}
        bodyStyle={selectSheetStyles.sheet}
        footer={
          <FormFooter
            onCancel={requestClose}
            onSave={handleSave}
            onDelete={target.mode === 'edit' ? () => setConfirmDelete(true) : undefined}
            saving={saving}
            safeArea={false}
          />
        }
      >
        <Text style={selectSheetStyles.sheetTitle}>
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
          minimumDate={
            dateLimits.startMinIso
              ? isoToLocalDate(dateLimits.startMinIso)
              : undefined
          }
          maximumDate={
            dateLimits.startMaxIso
              ? isoToLocalDate(dateLimits.startMaxIso)
              : undefined
          }
        />
        <DateField
          label="End (optional)"
          valueIso={endIso}
          dateDisplayFormat={dateFormat}
          onChangeIso={setEndIso}
          minimumDate={
            dateLimits.endMinIso
              ? isoToLocalDate(dateLimits.endMinIso)
              : undefined
          }
          maximumDate={
            dateLimits.endMaxIso
              ? isoToLocalDate(dateLimits.endMaxIso)
              : undefined
          }
        />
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
        onConfirm={async () => {
          setConfirmDelete(false);
          await onDelete?.();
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
  subcategoryId: string;
  parentBudgetId: string | null;
} {
  if (!target || target.mode === 'create') {
    return {
      categoryId: '',
      grain: 'month',
      amountText: '',
      startIso: buildBudgetBox('month', fyStartMonth, 0).startIso,
      endIso: '',
      subcategoryId: '',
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
      subcategoryId: row.subcategoryId ?? '',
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
    subcategoryId: '',
    parentBudgetId: parent.id,
  };
}
