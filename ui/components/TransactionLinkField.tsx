/**
 * Link-to-another-transaction control on transaction form (PRD §10.8 / 08a).
 * Opens shared full-screen search; pick returns via transactionLinkPick bridge.
 * Field chrome matches SelectField (§28.4 / fieldStyles).
 */

import { Ionicons } from '@expo/vector-icons';
import { useRouter, type Href } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';

import type { DateDisplayFormat } from '@/domain/dates';
import type { AmountDisplayFormat } from '@/domain/money';
import { FieldLabel } from '@/ui/components/FieldLabel';
import { fieldStyles } from '@/ui/components/fieldStyles';
import { setTransactionLinkPickListener } from '@/ui/navigation/transactionLinkPick';
import { colors, space } from '@/ui/theme/tokens';

type TransactionLinkFieldProps = {
  /** Detail / edit — read-only link display; no search or clear. */
  readOnly?: boolean;
  linkedTransactionId: string | null;
  linkedTransactionLabel: string | null;
  onChange: (id: string | null, label: string | null) => void;
  onOpenLinked?: () => void;
  /** Current transaction id when editing — excluded from pick results. */
  excludeTransactionId?: string | null;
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
    const qs = new URLSearchParams({ mode: 'link' });
    if (excludeTransactionId) {
      qs.set('excludeId', excludeTransactionId);
    }
    router.push(`/transactions/search?${qs.toString()}` as Href);
  }

  return (
    <View style={[fieldStyles.wrap, dense && fieldStyles.wrapDense]}>
      <FieldLabel label="Link to another transaction" />
      <View
        style={[
          fieldStyles.shell,
          locked && fieldStyles.shellDisabled,
        ]}
      >
        {hasLink ? (
          <>
            <AppPressable
              accessibilityRole="button"
              accessibilityLabel={`Linked: ${linkedTransactionLabel}`}
              disabled={!onOpenLinked}
              onPress={onOpenLinked}
              style={styles.valueTap}
            >
              <Text style={fieldStyles.valueTextFlex} numberOfLines={2}>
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
                    size={22}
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
                    name="chevron-down"
                    size={18}
                    color={colors.textMuted}
                  />
                </AppPressable>
              </View>
            ) : (
              <View style={styles.chevronSpacer} />
            )}
          </>
        ) : readOnly ? (
          <Text style={[fieldStyles.valueTextFlex, fieldStyles.valueMuted]}>
            None
          </Text>
        ) : (
          <AppPressable
            accessibilityRole="button"
            accessibilityLabel="Search transactions to link"
            accessibilityState={{ disabled: locked }}
            disabled={locked}
            onPress={openSearch}
            style={styles.emptyTap}
          >
            <Text
              style={[fieldStyles.valueTextFlex, fieldStyles.valueMuted]}
              numberOfLines={1}
            >
              Search transactions…
            </Text>
            <Ionicons name="chevron-down" size={18} color={colors.textMuted} />
          </AppPressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  valueTap: {
    flex: 1,
    minWidth: 0,
  },
  emptyTap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 0,
  },
  trailing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[4],
    marginLeft: space[8],
  },
  iconBtn: {
    padding: space[4],
  },
  chevronSpacer: {
    width: 18,
    marginLeft: space[8],
  },
});
