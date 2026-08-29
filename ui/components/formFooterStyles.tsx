/**
 * Shared Cancel · Delete · Save footer for full-screen forms
 * (AccountForm, TransactionForm, RecurringTemplateForm, notes) and overlay
 * editors (Budget Add/Edit, MasterEditorModal, card payment reminder,
 * attachment rename) (`safeArea={false}` — overlay already pads).
 *
 * Three `Button` chips (same kit as Settings / dialogs):
 * Cancel `secondary` · Delete `danger` · Save `success`.
 * Equal width lives on a plain View slot — never `flex: 1` on Button /
 * Pressable (Android Yoga collapse). Button already spreads
 * FORM_ACTION_PRESS_PROPS.
 *
 * Footer sits in its own elevated layer above the scroll sibling so
 * KeyboardAwareScroll cannot steal Cancel / Delete / Save hits.
 * Bottom safe-area is owned here (pair with Screen edges that omit `bottom`).
 *
 * Save / Delete / Cancel share `createExclusiveActionLock` so a second tap
 * in the same paint cannot fire. Pass the async write (`handleSubmit`), not
 * `() => void handleSubmit()`.
 */

import { useRef } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, BUTTON_HEIGHT } from '@/ui/components/Button';
import {
  createExclusiveActionLock,
  pressExclusive,
  type ExclusiveAction,
} from '@/ui/components/exclusiveActionLock';
import { colors, layout, space } from '@/ui/theme/tokens';

/** Chip row height — same 48 as every other Button. */
export const FORM_FOOTER_DOCK_HEIGHT = BUTTON_HEIGHT;

const FOOTER_V_PAD = space[10];
const CHIP_GAP = space[8];

/**
 * Bottom safe-area lift used by FormFooter (mirrors render math).
 * Keep in sync with `bottomLift` inside `FormFooter`.
 */
export function formFooterBottomLift(insetsBottom: number): number {
  return Math.max(
    insetsBottom - layout.extraBottomPadding,
    Platform.OS === 'android' ? 10 : 8,
  );
}

/**
 * Scroll clearance so a focused field sits above the sticky FormFooter
 * (chip row + vertical pads + safe-area lift) with a little breathing room.
 * Pass as `extraScrollHeight` on `KeyboardAwareScroll`.
 */
export function formFooterScrollClearance(insetsBottom: number): number {
  return (
    FORM_FOOTER_DOCK_HEIGHT +
    FOOTER_V_PAD * 2 +
    formFooterBottomLift(insetsBottom) +
    space[24]
  );
}

type FormFooterProps = {
  /** Solid navy shelf (TransactionForm type-wash isolation). */
  solid?: boolean;
  onCancel?: ExclusiveAction;
  onDelete?: ExclusiveAction;
  /**
   * Must return the in-flight write (pass `handleSubmit`, not
   * `() => void handleSubmit()`). React `saving` alone cannot block a
   * second tap in the same paint.
   */
  onSave: ExclusiveAction;
  /** Default "Save". */
  saveLabel?: string;
  cancelDisabled?: boolean;
  deleteDisabled?: boolean;
  saveDisabled?: boolean;
  deleting?: boolean;
  saving?: boolean;
  /**
   * Extra home-indicator lift under the chips. Default true for full-screen
   * forms (Screen omits the bottom edge). Overlay footers must pass false —
   * `CenteredOverlay` already pads the card.
   */
  safeArea?: boolean;
};

type ChipVariant = 'secondary' | 'danger' | 'success';

type ChipDef = {
  key: string;
  label: string;
  variant: ChipVariant;
  disabled: boolean;
  loading?: boolean;
  onPress: () => void;
};

/**
 * Form action shelf: equal-width Button chips.
 */
export function FormFooter({
  solid = false,
  onCancel,
  onDelete,
  onSave,
  saveLabel = 'Save',
  cancelDisabled = false,
  deleteDisabled = false,
  saveDisabled = false,
  deleting = false,
  saving = false,
  safeArea = true,
}: FormFooterProps) {
  const insets = useSafeAreaInsets();
  const bottomLift = safeArea ? formFooterBottomLift(insets.bottom) : 0;
  const lockRef = useRef(createExclusiveActionLock());

  const busy = saving || deleting;

  const chips: ChipDef[] = [];
  if (onCancel) {
    chips.push({
      key: 'cancel',
      label: 'Cancel',
      variant: 'secondary',
      disabled: cancelDisabled || busy,
      onPress: pressExclusive(lockRef.current, onCancel)!,
    });
  }
  if (onDelete) {
    chips.push({
      key: 'delete',
      label: 'Delete',
      variant: 'danger',
      disabled: deleteDisabled || busy,
      loading: deleting,
      onPress: pressExclusive(lockRef.current, onDelete)!,
    });
  }
  chips.push({
    key: 'save',
    label: saveLabel,
    variant: 'success',
    disabled: saveDisabled || busy,
    loading: saving,
    onPress: pressExclusive(lockRef.current, onSave)!,
  });

  return (
    <View
      collapsable={false}
      pointerEvents="box-none"
      style={[
        styles.footerShell,
        solid && styles.footerSolid,
        {
          paddingTop: FOOTER_V_PAD,
          paddingBottom: FOOTER_V_PAD + bottomLift,
        },
      ]}
    >
      <View
        style={styles.row}
        accessibilityRole="toolbar"
        collapsable={false}
      >
        {chips.map((chip) => (
          <View key={chip.key} style={styles.slot} collapsable={false}>
            <Button
              label={chip.label}
              variant={chip.variant}
              disabled={chip.disabled}
              loading={chip.loading}
              onPress={chip.onPress}
              accessibilityLabel={chip.label}
              style={styles.fill}
            />
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  /**
   * Elevated above KeyboardAwareScroll sibling so the scroll view never
   * wins hit-testing over Cancel/Delete/Save (common Android Fabric issue).
   */
  footerShell: {
    backgroundColor: 'transparent',
    paddingHorizontal: layout.screenHorizontalPadding,
    flexShrink: 0,
    zIndex: 50,
    ...Platform.select({
      android: { elevation: 24 },
      ios: {
        zIndex: 50,
      },
      default: {},
    }),
  },
  footerSolid: {
    backgroundColor: colors.background,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'stretch',
    width: '100%',
    gap: CHIP_GAP,
  },
  /** Equal-width column. Flex lives here — never on Button / Pressable. */
  slot: {
    flex: 1,
    minWidth: 0,
  },
  fill: {
    width: '100%',
  },
});
