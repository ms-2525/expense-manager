/**
 * SMS inbox parse-filter chips + matching count on the right.
 * Cycle / match: domain `inboxParseFilter`. Copy: `smsInboxParseFilterPaint`.
 */

import { memo, useCallback, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  formatGroupedCount,
  type AmountDisplayFormat,
} from '@/domain/money';
import {
  cycleSmsInboxParseFilter,
  isSmsInboxParseFilterKind,
  type SmsInboxParseFilters,
} from '@/domain/sms';
import {
  FilterChipStrip,
  type FilterChipItem,
} from '@/ui/components/FilterChipStrip';
import { buildSmsInboxParseFilterChips } from '@/ui/sms/smsInboxParseFilterPaint';
import { smsHelperText } from '@/ui/sms/smsHelperStyles';
import { fonts, space } from '@/ui/theme/tokens';

type SmsInboxParseFilterRowProps = {
  filters: SmsInboxParseFilters;
  matchCount: number;
  amountDisplayFormat: AmountDisplayFormat;
  onChange: (next: SmsInboxParseFilters) => void;
};

export const SmsInboxParseFilterRow = memo(function SmsInboxParseFilterRow({
  filters,
  matchCount,
  amountDisplayFormat,
  onChange,
}: SmsInboxParseFilterRowProps) {
  const chips: FilterChipItem[] = useMemo(
    () => buildSmsInboxParseFilterChips(filters),
    [filters],
  );
  const countLabel = formatGroupedCount(matchCount, amountDisplayFormat);
  const onSelect = useCallback(
    (key: string) => {
      if (!isSmsInboxParseFilterKind(key)) return;
      onChange(cycleSmsInboxParseFilter(filters, key));
    },
    [filters, onChange],
  );

  return (
    <View style={styles.row}>
      <FilterChipStrip
        chips={chips}
        fill
        onSelect={onSelect}
        style={styles.strip}
      />
      <Text
        style={styles.count}
        accessibilityRole="text"
        accessibilityLabel={`${countLabel} matching`}
      >
        {countLabel}
      </Text>
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
  },
  strip: {
    marginBottom: 0,
  },
  count: {
    ...smsHelperText.titleMeta,
    fontFamily: fonts.bold,
    fontVariant: ['tabular-nums'],
    flexShrink: 0,
    minWidth: space[20],
    textAlign: 'right',
  },
});
