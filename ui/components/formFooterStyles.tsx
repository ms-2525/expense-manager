/**
 * Shared Cancel · Delete · Save footer for full-screen forms
 * (AccountForm, TransactionForm).
 *
 * Segmented dock + icons (prototype/form-footer): one surface dock with
 * inner dividers; each action is icon + label stacked and centered.
 * Light action tint wells (amber / rose / green) + matching label/icon.
 *
 * Hit-target note: equal column width lives on a plain View (`segSlot`);
 * Pressable fills with width/height 100% (not absoluteFill). absoluteFill
 * often left only the icon/label touchable on Android while the tint still
 * painted full-cell.
 *
 * Bottom safe-area is owned by this footer (pair with Screen edges that
 * omit `bottom`).
 */

import { Ionicons } from '@expo/vector-icons';
import { type ComponentProps } from 'react';
import {
  ActivityIndicator,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppPressable } from '@/ui/components/AppPressable';

import { colors, fonts, fontSize, layout, space } from '@/ui/theme/tokens';

/** Dock height (icon + label). */
export const FORM_FOOTER_DOCK_HEIGHT = 58;

const FOOTER_V_PAD = space[10];
const ICON = 22;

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
 * (dock + vertical pads + safe-area lift) with a little breathing room.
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

type IonName = ComponentProps<typeof Ionicons>['name'];

type FormFooterProps = {
  /** Solid navy shelf (TransactionForm type-wash isolation). */
  solid?: boolean;
  onCancel?: () => void;
  onDelete?: () => void;
  onSave: () => void;
  /** Default "Save". */
  saveLabel?: string;
  cancelDisabled?: boolean;
  deleteDisabled?: boolean;
  saveDisabled?: boolean;
  deleting?: boolean;
  saving?: boolean;
};

type SegTone = 'cancel' | 'delete' | 'save';

type SegDef = {
  key: string;
  tone: SegTone;
  icon: IonName;
  label: string;
  disabled: boolean;
  loading?: boolean;
  onPress: () => void;
};

/**
 * Form action shelf: segmented dock with icon + label segments.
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
}: FormFooterProps) {
  const insets = useSafeAreaInsets();
  const bottomLift = formFooterBottomLift(insets.bottom);

  const busy = saving || deleting;

  const segs: SegDef[] = [];
  if (onCancel) {
    segs.push({
      key: 'cancel',
      tone: 'cancel',
      icon: 'close',
      label: 'Cancel',
      disabled: cancelDisabled || busy,
      onPress: onCancel,
    });
  }
  if (onDelete) {
    segs.push({
      key: 'delete',
      tone: 'delete',
      icon: 'trash-outline',
      label: 'Delete',
      disabled: deleteDisabled || busy,
      loading: deleting,
      onPress: onDelete,
    });
  }
  segs.push({
    key: 'save',
    tone: 'save',
    icon: 'checkmark',
    label: saveLabel,
    disabled: saveDisabled || busy,
    loading: saving,
    onPress: onSave,
  });

  return (
    <View
      style={[
        styles.footer,
        solid && styles.footerSolid,
        {
          paddingTop: FOOTER_V_PAD,
          paddingBottom: FOOTER_V_PAD + bottomLift,
        },
      ]}
    >
      {/* Border / fill on View — Android often drops borders on Pressable. */}
      <View style={styles.dock} accessibilityRole="toolbar">
        {segs.map((seg, i) => {
          const color = toneColor(seg.tone);
          const tint = toneTint(seg.tone);
          return (
            <View
              key={seg.key}
              style={[styles.segSlot, { backgroundColor: tint }]}
              collapsable={false}
            >
              {i > 0 ? (
                <View style={styles.divider} pointerEvents="none" />
              ) : null}
              <AppPressable
                accessibilityRole="button"
                accessibilityLabel={seg.label}
                disabled={seg.disabled || !!seg.loading}
                onPress={seg.onPress}
                style={({ pressed }) => [
                  styles.segPressable,
                  (seg.disabled || seg.loading) && styles.segDisabled,
                  pressed &&
                    !seg.disabled &&
                    !seg.loading &&
                    styles.segPressed,
                ]}
              >
                {seg.loading ? (
                  <ActivityIndicator color={color} size="small" />
                ) : (
                  <View
                    style={styles.segContent}
                    collapsable={false}
                    pointerEvents="none"
                  >
                    <Ionicons name={seg.icon} size={ICON} color={color} />
                    <Text
                      style={[styles.segLabel, { color }]}
                      numberOfLines={1}
                    >
                      {seg.label}
                    </Text>
                  </View>
                )}
              </AppPressable>
            </View>
          );
        })}
      </View>
    </View>
  );
}

function toneColor(tone: SegTone): string {
  if (tone === 'cancel') return colors.btnWarningLabel;
  if (tone === 'delete') return colors.btnDangerLabel;
  return colors.btnSuccessLabel;
}

/** Soft well behind each segment — same family as Button soft semantics. */
function toneTint(tone: SegTone): string {
  if (tone === 'cancel') return colors.btnWarningBg;
  if (tone === 'delete') return colors.btnDangerBg;
  return colors.btnSuccessBg;
}

const styles = StyleSheet.create({
  footer: {
    backgroundColor: 'transparent',
    paddingHorizontal: layout.screenHorizontalPadding,
    flexShrink: 0,
  },
  footerSolid: {
    backgroundColor: colors.background,
  },
  dock: {
    flexDirection: 'row',
    alignItems: 'stretch',
    height: FORM_FOOTER_DOCK_HEIGHT,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.28,
        shadowRadius: 12,
      },
      android: {
        elevation: 4,
      },
      default: {},
    }),
  },
  /**
   * Equal-width column + action tint. Sizes the cell; Pressable fills 100%.
   */
  segSlot: {
    flex: 1,
    minWidth: 0,
    height: FORM_FOOTER_DOCK_HEIGHT,
    position: 'relative',
    overflow: 'hidden',
  },
  divider: {
    position: 'absolute',
    left: 0,
    top: 12,
    bottom: 12,
    width: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    zIndex: 1,
  },
  /**
   * Full-cell hit target via percentage size (not absoluteFill).
   * Label/icon use pointerEvents none so the whole well receives presses.
   */
  segPressable: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  /** Icon above label — centered stack (non-interactive; parent owns press). */
  segContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  segDisabled: {
    opacity: 0.45,
  },
  segPressed: {
    opacity: 0.85,
    // Slight lift over the action tint on press.
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  segLabel: {
    marginTop: 3,
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
    letterSpacing: 0.15,
    includeFontPadding: false,
    textAlign: 'center',
    alignSelf: 'center',
    ...(Platform.OS === 'android'
      ? { textAlignVertical: 'center' as const }
      : null),
  },
});
