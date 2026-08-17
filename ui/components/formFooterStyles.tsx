/**
 * Shared Cancel · Delete · Save footer for full-screen forms
 * (AccountForm, TransactionForm, RecurringTemplateForm).
 *
 * Segmented dock + icons: one surface dock with inner dividers; each action
 * is icon + label stacked. Soft tint wells (amber / rose / green).
 *
 * Hit-target rules (Android Fabric + GestureHandlerRootView):
 * - Footer sits in its own elevated layer above the scroll sibling.
 * - Equal column width on plain View slots; Pressable uses explicit px size.
 * - AppPressable + FORM_ACTION_PRESS_PROPS (RNGH Pressable, no cancel-on-move).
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
import {
  AppPressable,
  FORM_ACTION_PRESS_PROPS,
} from '@/ui/components/AppPressable';

import { colors, fonts, fontSize, layout, radii, space } from '@/ui/theme/tokens';

/** Dock height (icon + label). */
export const FORM_FOOTER_DOCK_HEIGHT = 58;

const FOOTER_V_PAD = space[10];
/** Glyph size inside the fixed icon box. */
const ICON = 20;
const ICON_BOX = 22;
const LABEL_SIZE = fontSize.sm;
const LABEL_BOX = 16;
const STACK_GAP = 2;
/** icon box + gap + label box — used for equal vertical padding. */
const STACK_H = ICON_BOX + STACK_GAP + LABEL_BOX;
const STACK_PAD_V = Math.floor((FORM_FOOTER_DOCK_HEIGHT - STACK_H) / 2);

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
      {/* Border / fill on View — Android often drops borders on Pressable. */}
      <View
        style={styles.dock}
        accessibilityRole="toolbar"
        collapsable={false}
      >
        {segs.map((seg, i) => {
          const color = toneColor(seg.tone);
          const tint = toneTint(seg.tone);
          const inactive = seg.disabled || !!seg.loading;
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
                accessibilityState={{ disabled: inactive }}
                disabled={inactive}
                onPress={seg.onPress}
                {...FORM_ACTION_PRESS_PROPS}
                // Fill the slot; explicit min sizes so Fabric cannot collapse
                // the hit box to icon-only.
                style={({ pressed }) => [
                  styles.segPressable,
                  inactive && styles.segDisabled,
                  pressed && !inactive && styles.segPressed,
                ]}
              >
                <View
                  style={styles.segContent}
                  pointerEvents="none"
                  collapsable={false}
                >
                  {seg.loading ? (
                    <ActivityIndicator color={color} size="small" />
                  ) : (
                    <>
                      <View style={styles.segIconBox} collapsable={false}>
                        <Ionicons name={seg.icon} size={ICON} color={color} />
                      </View>
                      <View style={styles.segLabelBox} collapsable={false}>
                        <Text
                          style={[styles.segLabel, { color }]}
                          numberOfLines={1}
                        >
                          {seg.label}
                        </Text>
                      </View>
                    </>
                  )}
                </View>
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
        // Keep footer above scroll without a heavy shadow cast.
        zIndex: 50,
      },
      default: {},
    }),
  },
  footerSolid: {
    backgroundColor: colors.background,
  },
  dock: {
    flexDirection: 'row',
    alignItems: 'stretch',
    height: FORM_FOOTER_DOCK_HEIGHT,
    borderRadius: radii.card,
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
        elevation: 8,
      },
      default: {},
    }),
  },
  /** Equal-width column + action tint. Owns fixed height for centering. */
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
   * Full-cell hit target with explicit pixel size (not absoluteFill, not %).
   * Empty absoluteFill Pressables often never receive touches on Android;
   * percentage-only height has also measured as 0 on some Fabric builds.
   */
  segPressable: {
    width: '100%',
    height: FORM_FOOTER_DOCK_HEIGHT,
    minHeight: FORM_FOOTER_DOCK_HEIGHT,
    justifyContent: 'center',
    alignItems: 'stretch',
  },
  /**
   * Icon above label — equal pad centers the fixed stack. Non-interactive;
   * parent Pressable owns the press.
   */
  segContent: {
    flex: 1,
    width: '100%',
    paddingTop: STACK_PAD_V,
    paddingBottom: STACK_PAD_V,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  segIconBox: {
    width: ICON_BOX,
    height: ICON_BOX,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: STACK_GAP,
  },
  segLabelBox: {
    height: LABEL_BOX,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segDisabled: {
    opacity: 0.45,
  },
  segPressed: {
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  segLabel: {
    fontFamily: fonts.bold,
    fontSize: LABEL_SIZE,
    lineHeight: LABEL_BOX,
    height: LABEL_BOX,
    letterSpacing: 0.15,
    includeFontPadding: false,
    textAlign: 'center',
    ...(Platform.OS === 'android'
      ? { textAlignVertical: 'center' as const }
      : null),
  },
});
