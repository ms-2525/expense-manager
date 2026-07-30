import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { Button } from '@/ui/components/Button';
import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

export type WarningDetail = {
  /** Short label, e.g. "Transactions" */
  label: string;
  /** Quantified value, e.g. "12" or "None" */
  value: string;
};

type WarningDialogBase = {
  visible: boolean;
  title: string;
  /** Body copy under the title. */
  message: string;
  /** Optional quantified impact rows (counts, names, etc.). */
  details?: readonly WarningDetail[];
  /** Optional muted note under details (backup urge, irreversibility). */
  footnote?: string;
  /**
   * Visual tone for the dialog accent.
   * - danger: destructive deletes + validation / save failures
   * - warning: caution / discard (default for confirms)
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
  onCancel: () => void;
  onConfirm: () => void;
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

/**
 * Shared warning / notice popup for masters CRUD, form validation, and
 * destructive paths. Prefer this over system `Alert.alert` for app chrome.
 *
 * - **confirm** (default): Cancel + Confirm — quantified impact deletes.
 * - **notice**: single OK — name required, already exists, save failures.
 *
 * Parents own multi-step flows (e.g. account delete §9.4 two warnings) by
 * swapping title/message/details and re-opening.
 */
export function WarningDialog(props: WarningDialogProps) {
  const {
    visible,
    title,
    message,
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

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={loading ? undefined : onCancel}
      statusBarTranslucent
    >
      <View style={styles.root} accessibilityViewIsModal>
        <Pressable
          style={styles.backdrop}
          onPress={loading ? undefined : onCancel}
          accessibilityRole="button"
          accessibilityLabel="Dismiss"
        />
        <View
          style={[styles.card, { borderColor: accent }, style]}
          accessibilityRole="alert"
        >
          <View style={[styles.toneBar, { backgroundColor: accent }]} />
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>

          {details && details.length > 0 ? (
            <View style={styles.detailsBox}>
              {details.map((row, index) => (
                <View
                  key={`${row.label}-${index}`}
                  style={[
                    styles.detailRow,
                    index === details.length - 1 && styles.detailRowLast,
                  ]}
                >
                  <Text style={styles.detailLabel}>{row.label}</Text>
                  <Text style={styles.detailValue}>{row.value}</Text>
                </View>
              ))}
            </View>
          ) : null}

          {footnote ? <Text style={styles.footnote}>{footnote}</Text> : null}

          <View style={styles.actions}>
            {isNotice ? (
              <Button
                label={dismissLabel}
                variant="warning"
                onPress={onCancel}
                disabled={loading}
                style={styles.actionBtn}
              />
            ) : (
              <>
                <Button
                  label={dismissLabel}
                  variant="warning"
                  onPress={onCancel}
                  disabled={loading}
                  style={styles.actionBtn}
                />
                <Button
                  label={props.confirmLabel ?? 'Continue'}
                  variant={props.confirmDestructive ? 'danger' : 'success'}
                  onPress={props.onConfirm}
                  loading={loading}
                  disabled={loading}
                  style={styles.actionBtn}
                />
              </>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: space[20],
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.dialogBackdrop,
  },
  card: {
    borderRadius: radii.card,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    paddingHorizontal: space[16],
    paddingTop: space[16],
    paddingBottom: space[14],
    overflow: 'hidden',
  },
  toneBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3,
  },
  title: {
    marginTop: space[6],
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
    alignItems: 'center',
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
    flexShrink: 1,
    fontFamily: fonts.medium,
    fontSize: fontSize.base,
    color: colors.textMuted,
  },
  detailValue: {
    flexShrink: 0,
    fontFamily: fonts.semibold,
    fontSize: fontSize.base,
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
    marginTop: space[16],
    flexDirection: 'row',
    gap: space[10],
  },
  actionBtn: {
    flex: 1,
  },
});
