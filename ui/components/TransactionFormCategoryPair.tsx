/**
 * Category · Subcategory pair (income/expense only).
 * Shared by TransactionForm + RecurringTemplateForm — gears/manage live here once.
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
  /** Detail / locked template — no gear, no sheet open. */
  readOnly?: boolean;
  categoryOpenRequestId?: number;
  subOpenRequestId?: number;
  onCategoryChange: (categoryId: string | null) => void;
  onCategoryDismiss?: () => void;
  onSubcategoryChange: (subcategoryId: string | null) => void;
  onSubcategoryDismiss?: () => void;
  /** Closed pair title + Category open-sheet gear → Categories list. */
  onManageCategories?: () => void;
  /** Subcategory open-sheet gear → Subcategories (optional category scroll). */
  onManageSubcategories?: () => void;
};

export function TransactionFormCategoryPair({
  categoryOptions,
  subOptions,
  categoryId,
  subcategoryId,
  saving,
  subDisabled,
  readOnly = false,
  categoryOpenRequestId,
  subOpenRequestId,
  onCategoryChange,
  onCategoryDismiss,
  onSubcategoryChange,
  onSubcategoryDismiss,
  onManageCategories,
  onManageSubcategories,
}: Props) {
  const categoryGear =
    !readOnly && onManageCategories ? onManageCategories : undefined;
  const subcategoryGear =
    !readOnly && onManageSubcategories ? onManageSubcategories : undefined;

  return (
    <TransactionFieldGroup>
      <View style={styles.fieldBlock}>
        <FieldLabel
          label="Category"
          pairLabel="Subcategory"
          required
          onGearPress={categoryGear}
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
            readOnly={readOnly}
            searchThreshold={6}
            openRequestId={categoryOpenRequestId}
            onGearPress={categoryGear}
            gearAccessibilityLabel="Manage categories"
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
            readOnly={readOnly}
            searchThreshold={6}
            openRequestId={subOpenRequestId}
            onGearPress={subcategoryGear}
            gearAccessibilityLabel="Manage subcategories"
          />
        </View>
      </View>
    </TransactionFieldGroup>
  );
}
