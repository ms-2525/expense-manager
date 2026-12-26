import { type ReactNode, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { Button } from '@/ui/components/Button';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import {
  createExclusiveActionLock,
  pressExclusive,
  type ExclusiveAction,
} from '@/ui/components/exclusiveActionLock';
import {
  DIALOG_DISMISS_VARIANT,
  confirmPaint,
} from '@/ui/components/dialogActionPaint';
import { SwapFadeView } from '@/ui/motion';
import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

export type WarningDetail = {
  /** Short label, e.g. "Transactions" */
  label: string;
  /** Quantified value, e.g. "12" or "None" */
  value: string;
  /** Optional value colour (SMS Granted / Missing). Default `textPrimary`. */
  valueColor?: string;
};

type WarningDialogBase = {
  visible: boolean;
  title: string;
  /** Body copy under the title. Omit when using `children`. */
  message?: string;
  /** Optional custom body (callouts, bullets) between title and details. */
  children?: ReactNode;
  /** Optional quantified impact rows (counts, names, etc.). */
  details?: readonly WarningDetail[];
  /** Optional muted note under details (backup urge, irreversibility). */
  footnote?: ReactNode;
  /**
   * Visual tone for the dialog accent.
   * - danger: destructive deletes + save / load failures
   * - warning: caution / discard + friendly / validation notices (default)
   */
  tone?: 'warning' | 'danger';
  loading?: boolean;
  /** Optional extra style on the card. */
  style?: StyleProp<ViewStyle>;
};

/** Two-action confirm (Cancel + Continue/Delete). */
export type WarningConfirmDialogProps = WarningDialogBase & {
  mode?: 'confirm';
  cancelLabel?: string;
  confirmLabel?: string;
  /** Confirm uses danger (red) when true; otherwise success (green). */
  confirmDestructive?: boolean;
  onCancel: ExclusiveAction;
  onConfirm: ExclusiveAction;
};

/**
 * Single-action notice for validation / save / soft errors.
 * Same card chrome as confirms — one system, not a parallel Alert UI.
 */
export type WarningNoticeDialogProps = WarningDialogBase & {
  mode: 'notice';
  /** Primary dismiss label (default "OK"). */
  cancelLabel?: string;
  onCancel: () => void;
};

export type WarningDialogProps =
  | WarningConfirmDialogProps
  | WarningNoticeDialogProps;

export type WarningDialogBodyProps = {
  title: string;
  message?: string;
  children?: ReactNode;
  details?: readonly WarningDetail[];
  footnote?: ReactNode;
};

/**
 * Title / message / details / footnote — dialog-family chrome (pad 16/16/14).
 * SMS Helper permissions + capture dialogs reuse this instead of copying styles.
 */
export function WarningDialogBody({
  title,
  message,
  children,
  details,
  footnote,
}: WarningDialogBodyProps) {
  return (
    <View style={warningDialogStyles.alertBody} accessibilityRole="alert">
      <Text style={warningDialogStyles.title}>{title}</Text>
      {message ? (
        <Text style={warningDialogStyles.message}>{message}</Text>
      ) : null}
      {children}

      {details && details.length > 0 ? (
        <View style={warningDialogStyles.detailsBox}>
          {details.map((row, index) => (
            <View
              key={`${row.label}-${index}`}
              style={[
                warningDialogStyles.detailRow,
                index === details.length - 1 && warningDialogStyles.detailRowLast,
              ]}
            >
              <Text style={warningDialogStyles.detailLabel}>{row.label}</Text>
              <Text
                style={[
                  warningDialogStyles.detailValue,
                  row.valueColor ? { color: row.valueColor } : null,
                ]}
              >
                {row.value}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      {footnote != null ? (
        <Text style={warningDialogStyles.footnote}>{footnote}</Text>
      ) : null}
    </View>
  );
}

/**
 * Shared warning / notice popup for masters CRUD, form validation, and
 * destructive paths. Prefer this over system `Alert.alert` for app chrome.
 *
 * - **confirm** (default): Cancel + Confirm — quantified impact deletes.
 * - **notice**: single OK — name required / backup ready (warning);
 *   save / load failures (danger).
 *
 * Parents own multi-step flows (e.g. account delete §9.4 two warnings) by
 * swapping title/message/details and re-opening.
 */
export function WarningDialog(props: WarningDialogProps) {
  const confirmLockRef = useRef(createExclusiveActionLock());
  const {
    visible,
    title,
    message,
    children,
    details,
    footnote,
    tone = 'warning',
    cancelLabel,
    loading = false,
    onCancel,
    style,
  } = props;

  const isNotice = props.mode === 'notice';
  const accent =
    tone === 'danger' ? colors.dialogAccentDanger : colors.dialogAccentWarning;
  const dismissLabel = cancelLabel ?? (isNotice ? 'OK' : 'Cancel');
  const confirmHue = confirmPaint(
    !isNotice && props.confirmDestructive === true,
  );

  // Sticky under scroll (same as overlay editors) — CTAs inside ScrollView
  // lose hit-testing to the full-screen backdrop dismiss layer on Android Fabric.
  const actionRow = (
    <View
      style={warningDialogStyles.actions}
      collapsable={false}
      pointerEvents="auto"
    >
      {isNotice ? (
        <Button
          label={dismissLabel}
          variant={DIALOG_DISMISS_VARIANT}
          onPress={onCancel}
          disabled={loading}
          style={warningDialogStyles.actionBtn}
        />
      ) : (
        <>
          <Button
            label={dismissLabel}
            variant={DIALOG_DISMISS_VARIANT}
            onPress={onCancel}
            disabled={loading}
            style={warningDialogStyles.actionBtn}
          />
          <Button
            label={props.confirmLabel ?? 'Continue'}
            variant={confirmHue.variant}
            onPress={pressExclusive(confirmLockRef.current, props.onConfirm)}
            loading={loading}
            disabled={loading}
            style={warningDialogStyles.actionBtn}
          />
        </>
      )}
    </View>
  );

  const swapKey = JSON.stringify([
    title,
    message ?? '',
    details ?? [],
    typeof footnote === 'string' || typeof footnote === 'number'
      ? String(footnote)
      : footnote != null,
    children != null,
  ]);

  return (
    <CenteredOverlay
      visible={visible}
      onDismiss={onCancel}
      dismissOnBackdrop={!loading}
      motionVariant="dialog"
      cardStyle={[{ borderColor: accent }, style]}
      bodyStyle={warningDialogStyles.body}
      footer={actionRow}
    >
      <SwapFadeView swapKey={swapKey} style={warningDialogStyles.alertBody}>
        <WarningDialogBody
          title={title}
          message={message}
          details={details}
          footnote={footnote}
        >
          {children}
        </WarningDialogBody>
      </SwapFadeView>
    </CenteredOverlay>
  );
}

export const warningDialogStyles = StyleSheet.create({
  body: {
    paddingHorizontal: space[16],
    paddingTop: space[16],
    paddingBottom: space[14],
  },
  /** Shrink-wrap so Android does not stretch details into empty vertical space. */
  alertBody: {
    flexGrow: 0,
    width: '100%',
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xl,
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  message: {
    marginTop: space[8],
    fontFamily: fonts.regular,
    fontSize: fontSize.body,
    lineHeight: 22,
    color: colors.textSoft,
  },
  detailsBox: {
    marginTop: space[14],
    borderRadius: radii.md,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    paddingHorizontal: space[12],
    paddingVertical: space[4],
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: space[12],
    paddingVertical: space[8],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.stroke,
  },
  detailRowLast: {
    borderBottomWidth: 0,
  },
  detailLabel: {
    flexShrink: 0,
    maxWidth: '42%',
    fontFamily: fonts.medium,
    fontSize: fontSize.base,
    color: colors.textMuted,
  },
  detailValue: {
    flex: 1,
    flexShrink: 1,
    minWidth: 0,
    fontFamily: fonts.semibold,
    fontSize: fontSize.base,
    lineHeight: 20,
    color: colors.textPrimary,
    textAlign: 'right',
  },
  footnote: {
    marginTop: space[12],
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    lineHeight: 18,
    color: colors.textMuted,
  },
  actions: {
    // Full-width stack so long labels (Share attachments zip) are not clipped.
    flexDirection: 'column',
    gap: space[10],
    paddingHorizontal: space[16],
    paddingTop: space[12],
    paddingBottom: space[14],
  },
  actionBtn: {
    alignSelf: 'stretch',
  },
});
