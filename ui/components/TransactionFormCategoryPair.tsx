/**
 * Category · Subcategory pair (income/expense only).
 * Extract-only from TransactionForm (R4).
 */

import { View } from 'react-native';

import { FieldLabel } from '@/ui/components/FieldLabel';
import { SelectField, type SelectOption } from '@/ui/components/SelectField';
import {
  TransactionFieldGroup,
} from '@/ui/components/transactionFormChrome';
import { transactionFormLayoutStyles as styles } from '@/ui/components/transactionFormLayoutStyles';

type Props = {
  categoryOptions: SelectOption[];
  subOptions: SelectOption[];
  categoryId: string | null;
  subcategoryId: string | null;
  saving: boolean;
  subDisabled: boolean;
  categoryOpenRequestId: number;
  subOpenRequestId: number;
  onCategoryChange: (categoryId: string | null) => void;
  onCategoryDismiss: () => void;
  onSubcategoryChange: (subcategoryId: string | null) => void;
  onSubcategoryDismiss: () => void;
  onManageCategories: () => void;
};

export function TransactionFormCategoryPair({
  categoryOptions,
  subOptions,
  categoryId,
  subcategoryId,
  saving,
  subDisabled,
  categoryOpenRequestId,
  subOpenRequestId,
  onCategoryChange,
  onCategoryDismiss,
  onSubcategoryChange,
  onSubcategoryDismiss,
  onManageCategories,
}: Props) {
  return (
    <TransactionFieldGroup>
      <View style={styles.fieldBlock}>
        <FieldLabel
          label="Category"
          pairLabel="Subcategory"
          required
          onGearPress={onManageCategories}
          gearAccessibilityLabel="Manage categories"
        />
        <View style={styles.pairChrome}>
          <SelectField
            hideLabel
            embedded
            dense
            wrapValue
            options={categoryOptions}
            value={categoryId}
            onChange={onCategoryChange}
            onDismissWithoutSelection={onCategoryDismiss}
            placeholder="Category"
            sheetTitle="Category"
            disabled={saving}
            searchThreshold={6}
            openRequestId={categoryOpenRequestId}
          />
          <View style={styles.pairDivider} />
          <SelectField
            hideLabel
            embedded
            dense
            wrapValue
            options={subOptions}
            value={subcategoryId}
            onChange={onSubcategoryChange}
            onDismissWithoutSelection={onSubcategoryDismiss}
            placeholder="Subcategory"
            allowNone
            noneLabel="None"
            sheetTitle="Subcategory"
            disabled={subDisabled}
            searchThreshold={6}
            openRequestId={subOpenRequestId}
          />
        </View>
      </View>
    </TransactionFieldGroup>
  );
}
