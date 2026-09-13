/**
 * Add / edit one SMS mapping. Match rules are validated by the store
 * (ticket-01 engine); errors stay on this form.
 */

import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { Category, Payee, Subcategory } from '@/storage/local';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { FormFooter } from '@/ui/components/formFooterStyles';
import { SelectField } from '@/ui/components/SelectField';
import { TextField } from '@/ui/components/TextField';
import { masterOptionLabel } from '@/ui/components/transactionFormOptionLabels';
import { selectSheetStyles } from '@/ui/components/selectSheetStyles';
import { space } from '@/ui/theme/tokens';

import type { SmsMapping } from '../domain';
import { SmsFieldMixList } from './SmsFieldMixList';
import {
  mixedSelectOptions,
  type SmsFieldView,
} from './smsSuggestionsModel';

export type SmsMappingDraft = {
  match: string;
  categoryId: string | null;
  subcategoryId: string | null;
  payeeId: string | null;
};

export type SmsMappingFields = {
  category?: SmsFieldView;
  subcategory?: SmsFieldView;
  payee?: SmsFieldView;
};

/** Opened from a suggestion: match text, prefill, and mixed-field options. */
export type SmsMappingEditorSeed = {
  initialMatch: string;
  draft: SmsMappingDraft;
  fields?: SmsMappingFields;
};

type Props = {
  visible: boolean;
  editing: SmsMapping | null;
  seed?: SmsMappingEditorSeed | null;
  categories: readonly Category[];
  subcategories: readonly Subcategory[];
  payees: readonly Payee[];
  saving: boolean;
  onDismiss: () => void;
  onSave: (draft: SmsMappingDraft) => void | Promise<void>;
  onDelete?: () => void;
};

export function SmsMappingEditorSheet({
  visible,
  editing,
  seed,
  categories,
  subcategories,
  payees,
  saving,
  onDismiss,
  onSave,
  onDelete,
}: Props) {
  const [match, setMatch] = useState('');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [subcategoryId, setSubcategoryId] = useState<string | null>(null);
  const [payeeId, setPayeeId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    if (editing) {
      setMatch(editing.match);
      setCategoryId(editing.categoryId);
      setSubcategoryId(editing.subcategoryId);
      setPayeeId(editing.payeeId);
    } else if (seed) {
      setMatch(seed.initialMatch);
      setCategoryId(seed.draft.categoryId);
      setSubcategoryId(seed.draft.subcategoryId);
      setPayeeId(seed.draft.payeeId);
    } else {
      setMatch('');
      setCategoryId(null);
      setSubcategoryId(null);
      setPayeeId(null);
    }
    setError(null);
  }, [visible, editing, seed]);

  const fields = editing ? undefined : (seed?.fields ?? undefined);

  const categoryOptions = useMemo(
    () =>
      mixedSelectOptions(
        fields?.category,
        categories.map((category) => ({
          value: category.id,
          label: masterOptionLabel(category.icon, category.name),
        })),
      ),
    [fields?.category, categories],
  );

  const subcategoryOptions = useMemo(
    () =>
      mixedSelectOptions(
        fields?.subcategory,
        subcategories
          .filter((subcategory) => subcategory.categoryId === categoryId)
          .map((subcategory) => ({
            value: subcategory.id,
            label: masterOptionLabel(subcategory.icon, subcategory.name),
          })),
      ),
    [fields?.subcategory, subcategories, categoryId],
  );

  const payeeOptions = useMemo(
    () =>
      mixedSelectOptions(
        fields?.payee,
        payees.map((payee) => ({
          value: payee.id,
          label: masterOptionLabel(payee.icon, payee.name),
        })),
      ),
    [fields?.payee, payees],
  );

  function handleCategoryChange(next: string | null) {
    setCategoryId(next);
    setError(null);
    setSubcategoryId((prev) =>
      prev && subcategories.some((s) => s.id === prev && s.categoryId === next)
        ? prev
        : null,
    );
  }

  async function handleSave() {
    setError(null);
    try {
      await onSave({ match: match.trim(), categoryId, subcategoryId, payeeId });
    } catch (e) {
      setError(
        e instanceof Error ? e.message : 'Could not save this mapping.',
      );
    }
  }

  return (
    <CenteredOverlay
      visible={visible}
      onDismiss={onDismiss}
      bodyStyle={selectSheetStyles.sheet}
      footer={
        <FormFooter
          safeArea={false}
          onCancel={onDismiss}
          onSave={handleSave}
          onDelete={editing && onDelete ? onDelete : undefined}
          saving={saving}
        />
      }
    >
      <Text style={selectSheetStyles.sheetTitle}>
        {editing ? 'Edit mapping' : 'Add mapping'}
      </Text>
      <TextField
        label="Word in SMS"
        value={match}
        onChangeText={(text) => {
          setMatch(text);
          if (error) setError(null);
        }}
        placeholder="(swiggy+upi), (zomato)"
        hint="Plus = every word. Comma = any group."
        autoCapitalize="none"
        autoCorrect={false}
        editable={!saving}
        error={error}
      />
      <View style={styles.fields}>
        <SelectField
          label={fields?.category?.status === 'mixed' ? 'Category · mixed' : 'Category'}
          value={categoryId}
          options={categoryOptions}
          onChange={handleCategoryChange}
          allowNone
          noneLabel="None"
          placeholder="None"
          sheetTitle="Category"
          searchThreshold={6}
          disabled={saving}
        />
        {fields?.category?.status === 'mixed' ? (
          <SmsFieldMixList items={fields.category.mix} title="Category · mixed" />
        ) : null}
        <SelectField
          label={
            fields?.subcategory?.status === 'mixed'
              ? 'Subcategory · mixed'
              : 'Subcategory'
          }
          value={subcategoryId}
          options={subcategoryOptions}
          onChange={(next) => {
            setSubcategoryId(next);
            if (error) setError(null);
          }}
          allowNone
          noneLabel="None"
          placeholder="None"
          sheetTitle="Subcategory"
          searchThreshold={6}
          disabled={saving || !categoryId}
        />
        {fields?.subcategory?.status === 'mixed' && categoryId ? (
          <SmsFieldMixList
            items={fields.subcategory.mix}
            title="Subcategory · mixed"
          />
        ) : null}
        <SelectField
          label={fields?.payee?.status === 'mixed' ? 'Payee · mixed' : 'Payee'}
          value={payeeId}
          options={payeeOptions}
          onChange={(next) => {
            setPayeeId(next);
            if (error) setError(null);
          }}
          allowNone
          noneLabel="None"
          placeholder="None"
          sheetTitle="Payee"
          searchThreshold={6}
          disabled={saving}
        />
        {fields?.payee?.status === 'mixed' ? (
          <SmsFieldMixList items={fields.payee.mix} title="Payee · mixed" />
        ) : null}
      </View>
    </CenteredOverlay>
  );
}

const styles = StyleSheet.create({
  fields: {
    gap: space[12],
  },
});
