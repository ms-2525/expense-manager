/**
 * Link-to-another-transaction control on transaction form (PRD §10.8 / 08a).
 * Opens shared full-screen search; pick returns via transactionLinkPick bridge.
 * Empty / pick chrome matches Attach (ClosedAffordanceField + icon well).
 */

import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Keyboard, StyleSheet, Text, View } from 'react-native';

import type { DateDisplayFormat } from '@/domain/dates';
import type { AmountDisplayFormat } from '@/domain/money';
import { AppPressable } from '@/ui/components/AppPressable';
import { ClosedAffordanceField } from '@/ui/components/ClosedAffordanceField';
import { FieldAffordanceWell } from '@/ui/components/FieldAffordanceWell';
import { FieldLabel } from '@/ui/components/FieldLabel';
import { fieldStyles } from '@/ui/components/fieldStyles';
import { pickerSheetStyles } from '@/ui/components/pickerSheetStyles';
import { setTransactionLinkPickListener } from '@/ui/navigation/transactionLinkPick';
import { buildTransactionSearchHref } from '@/ui/navigation/transactionSearchRoute';
import { colors, iconSize, space } from '@/ui/theme/tokens';

type TransactionLinkFieldProps = {
  /** Detail / edit — read-only link display; no search or clear. */
  readOnly?: boolean;
  linkedTransactionId: string | null;
  linkedTransactionLabel: string | null;
  onChange: (id: string | null, label: string | null) => void;
  onOpenLinked?: () => void;
  /** Current transaction id when editing — excluded from pick results. */
  excludeTransactionId?: string | null;
  /** Pre-select account filter(s) in link search. */
  searchAccountIds?: readonly string[];
  disabled?: boolean;
  /** Drop bottom margin when parent group owns spacing. */
  dense?: boolean;
  currencySymbol: string;
  dateDisplayFormat: DateDisplayFormat;
  amountDisplayFormat: AmountDisplayFormat;
};

export function TransactionLinkField({
  readOnly = false,
  linkedTransactionId,
  linkedTransactionLabel,
  onChange,
  onOpenLinked,
  excludeTransactionId,
  searchAccountIds = [],
  disabled = false,
  dense = false,
}: TransactionLinkFieldProps) {
  const router = useRouter();
  const hasLink = linkedTransactionId != null && linkedTransactionLabel != null;
  const locked = disabled || readOnly;

  // Stay registered while the form is mounted (search is pushed on top of the stack).
  useEffect(() => {
    if (readOnly) return;
    setTransactionLinkPickListener((pick) => {
      onChange(pick.id, pick.label);
    });
    return () => setTransactionLinkPickListener(null);
  }, [onChange, readOnly]);

  function openSearch() {
    if (locked) return;
    // Dismiss form field focus before push — avoids Android
    // "Error measuring text field" from the form KeyboardAwareScroll.
    Keyboard.dismiss();
    router.push(
      buildTransactionSearchHref({
        mode: 'link',
        excludeTransactionId,
        accountIds: searchAccountIds,
      }),
    );
  }

  return (
    <View style={[fieldStyles.wrap, dense && fieldStyles.wrapDense]}>
      <FieldLabel label="Link to another transaction" />

      {hasLink ? (
        <View
          style={[
            fieldStyles.shellAffordance,
            // Form busy greys; detail readOnly keeps full value color.
            disabled && fieldStyles.shellDisabled,
          ]}
        >
          <FieldAffordanceWell icon="link-outline" side="left" />
          <AppPressable
            accessibilityRole="button"
            accessibilityLabel={`Linked: ${linkedTransactionLabel}`}
            disabled={!onOpenLinked}
            onPress={onOpenLinked}
            style={pickerSheetStyles.closedValue}
          >
            <Text
              style={pickerSheetStyles.closedValueText}
              numberOfLines={1}
            >
              {linkedTransactionLabel}
            </Text>
          </AppPressable>
          {!locked ? (
            <View style={styles.trailing}>
              <AppPressable
                accessibilityRole="button"
                accessibilityLabel="Clear link"
                onPress={() => onChange(null, null)}
                hitSlop={8}
                style={styles.iconBtn}
              >
                <Ionicons
                  name="close-circle"
                  size={iconSize.close}
                  color={colors.textMuted}
                />
              </AppPressable>
              <AppPressable
                accessibilityRole="button"
                accessibilityLabel="Change link"
                onPress={openSearch}
                hitSlop={8}
                style={styles.iconBtn}
              >
                <Ionicons
                  name="search-outline"
                  size={iconSize.chevron}
                  color={colors.textMuted}
                />
              </AppPressable>
            </View>
          ) : null}
        </View>
      ) : (
        <ClosedAffordanceField
          accessibilityLabel={
            readOnly ? 'No linked transaction' : 'Link transaction'
          }
          disabled={locked}
          onPress={openSearch}
        >
          <FieldAffordanceWell icon="link-outline" side="left" />
          <View style={pickerSheetStyles.closedValue}>
            <Text
              style={[
                pickerSheetStyles.closedValueText,
                readOnly && pickerSheetStyles.closedValueMuted,
              ]}
              numberOfLines={1}
            >
              {readOnly ? 'None' : 'Link transaction'}
            </Text>
          </View>
        </ClosedAffordanceField>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  trailing: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
    gap: space[4],
    paddingRight: space[8],
  },
  iconBtn: {
    padding: space[4],
  },
});
