/**
 * SMS inbox parse-filter chips + count-only chip on the right.
 * Cycle / match: domain `inboxParseFilter`. Copy: `smsInboxParseFilterPaint`.
 */

import { memo, useCallback, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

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
  FilterChip,
  FilterChipStrip,
  type FilterChipItem,
} from '@/ui/components/FilterChipStrip';
import {
  buildSmsInboxParseFilterChips,
  smsInboxMatchCountAccessibilityLabel,
} from '@/ui/sms/smsInboxParseFilterPaint';
import { space } from '@/ui/theme/tokens';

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
      <FilterChip
        chip={{
          key: 'matches',
          label: countLabel,
          accessibilityLabel: smsInboxMatchCountAccessibilityLabel(countLabel),
        }}
        selected
      />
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
});
