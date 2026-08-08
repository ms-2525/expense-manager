/**
 * Pure masters helpers (PRD §12 / §12.7 / §12.8).
 * No I/O — storage owns SQLite cascades.
 */

import { SYSTEM_CATEGORY_NAME } from './systemCategory';

export {
  SYSTEM_CATEGORY_NAME,
  SYSTEM_OTHERS_ICON,
} from './systemCategory';

export type CategoryKind = 'income' | 'expense';

export {
  MASTER_TYPES,
  MASTER_SCOPE_SWITCH_TYPES,
  cashbackRateIdentityKey,
  categoryIdentityKey,
  filterMastersForScope,
  isCategoryFamilyMasterType,
  nameIdentityKey,
  pairedScopeMasterTypes,
  pickMergeSurvivors,
  resolveMasterOwnerAccountId,
  subcategoryIdentityKey,
  type MasterScope,
  type MasterScopeSwitchType,
  type MasterType,
  type TxnTypeForMasters,
} from './scope';
export {
  LEGACY_IONICON_TO_EMOJI,
  normalizeMasterEmoji,
  resolveMasterEmoji,
} from './masterEmoji';
export { isLetterOrNumberIcon } from './letterIcon';
export {
  bumpMasterEmojiPicker,
  MASTER_EMOJI_PICKER_CAP,
  MASTER_EMOJI_PICKER_DEFAULTS,
  resolveMasterEmojiPicker,
  type MasterPickerEmoji,
} from './masterEmojiPicker';
export {
  assertInvestmentCategoryWrite,
  normalizeCategoryInvestmentFlag,
  type InvestmentCategoryRuleInput,
} from './investmentCategory';

/** System Others: not editable, not deletable, no subcategories. */
export function isSystemOthersCategory(row: {
  name: string;
  isSystem: boolean;
}): boolean {
  return row.isSystem === true && row.name === SYSTEM_CATEGORY_NAME;
}

export function assertCanEditCategory(row: {
  name: string;
  isSystem: boolean;
}): void {
  if (isSystemOthersCategory(row)) {
    throw new Error('System Others cannot be edited.');
  }
}

export function assertCanDeleteCategory(row: {
  name: string;
  isSystem: boolean;
}): void {
  if (isSystemOthersCategory(row)) {
    throw new Error('System Others cannot be deleted.');
  }
}

/** New subcategories are never allowed under system Others. */
export function assertCanAddSubcategory(parent: {
  name: string;
  isSystem: boolean;
}): void {
  if (isSystemOthersCategory(parent)) {
    throw new Error('Others cannot have subcategories.');
  }
}

/**
 * On a transaction, subcategory must belong to the selected category (or be empty).
 */
export function subcategoryMatchesCategory(
  subcategoryCategoryId: string | null | undefined,
  transactionCategoryId: string | null | undefined,
): boolean {
  if (!subcategoryCategoryId) return true;
  if (!transactionCategoryId) return false;
  return subcategoryCategoryId === transactionCategoryId;
}

export function assertSubcategoryBelongsToCategory(
  subcategoryCategoryId: string,
  parentCategoryId: string,
): void {
  if (subcategoryCategoryId !== parentCategoryId) {
    throw new Error('Subcategory must belong to the selected category.');
  }
}
