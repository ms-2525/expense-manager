/**
 * Recurring catch-up list row — same shell + attached footer pattern as
 * SMS inbox (card joined to action strip).
 */

import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { AmountDisplayFormat } from '@/domain/money';
import { Button } from '@/ui/components/Button';
import {
  GlobalTransactionLedgerCard,
  type GlobalLedgerCardItem,
} from '@/ui/components/GlobalTransactionLedgerCard';
import { LedgerCardActionFooter } from '@/ui/components/LedgerCardActionFooter';
import {
  colors,
  fonts,
  fontSize,
  layout,
  space,
} from '@/ui/theme/tokens';

const ROW_MARGIN_BOTTOM = space[14];

export type CatchUpCandidateRowItem = GlobalLedgerCardItem & {
  key: string;
  templateName: string | null;
};

type CatchUpCandidateRowProps = {
  item: CatchUpCandidateRowItem;
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
  disabled?: boolean;
  acceptBusy?: boolean;
  onAccept: () => void;
  onEdit: () => void;
  onCancel: () => void;
};

/** Memoized catch-up row — global card + SMS-style attached actions. */
export const CatchUpCandidateRow = memo(function CatchUpCandidateRow({
  item,
  currencySymbol,
  amountDisplayFormat,
  disabled = false,
  acceptBusy = false,
  onAccept,
  onEdit,
  onCancel,
}: CatchUpCandidateRowProps) {
  return (
    <View style={styles.shell}>
      {item.templateName ? (
        <Text style={styles.templateTag} numberOfLines={1}>
          {item.templateName}
        </Text>
      ) : null}
      <GlobalTransactionLedgerCard
        item={item}
        currencySymbol={currencySymbol}
        amountDisplayFormat={amountDisplayFormat}
        applyScreenInset={false}
        footerAttached
        onPress={onEdit}
      />
      <LedgerCardActionFooter>
        <Button
          label="Cancel"
          variant="warning"
          compact
          disabled={disabled}
          onPress={onCancel}
          accessibilityLabel="Cancel occurrence"
          style={styles.flexBtn}
        />
        <Button
          label="Edit"
          variant="secondary"
          compact
          disabled={disabled}
          onPress={onEdit}
          accessibilityLabel="Edit before accept"
          style={styles.flexBtn}
        />
        <Button
          label="Accept"
          variant="success"
          compact
          disabled={disabled}
          loading={acceptBusy}
          onPress={onAccept}
          accessibilityLabel="Accept and post transaction"
          style={styles.flexBtn}
        />
      </LedgerCardActionFooter>
    </View>
  );
});

const styles = StyleSheet.create({
  shell: {
    marginHorizontal: layout.screenHorizontalPadding,
    marginBottom: ROW_MARGIN_BOTTOM,
  },
  templateTag: {
    marginBottom: space[6],
    fontFamily: fonts.semibold,
    fontSize: fontSize.xs,
    color: colors.accentPurple,
  },
  flexBtn: { flex: 1 },
});
