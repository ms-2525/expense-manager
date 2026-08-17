/**
 * Search overlay for picking a refund link target (PRD §10.8).
 * CenteredOverlay + select sheet chrome — same as SelectField (§28.4).
 */

import { useEffect, useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';

import type { DateDisplayFormat } from '@/domain/dates';
import type { AmountDisplayFormat } from '@/domain/money';
import type { TransactionLinkSearchRow } from '@/domain/transactions';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { fieldStyles } from '@/ui/components/fieldStyles';
import {
  SelectSheetRow,
  selectSheetListMaxHeight,
  selectSheetStyles,
} from '@/ui/components/selectSheetStyles';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import { formatTransactionLinkLabel } from '@/ui/presentation/transactionLinkLabels';
import { colors, fonts, fontSize, moneyFlow, radii, space } from '@/ui/theme/tokens';

type TransactionLinkSearchOverlayProps = {
  visible: boolean;
  onDismiss: () => void;
  onSelect: (row: TransactionLinkSearchRow) => void;
  search: (query: string) => Promise<TransactionLinkSearchRow[]>;
  currencySymbol: string;
  dateDisplayFormat: DateDisplayFormat;
  amountDisplayFormat: AmountDisplayFormat;
};

function typeLabel(type: TransactionLinkSearchRow['type']): string {
  if (type === 'income') return 'Income';
  if (type === 'transfer') return 'Transfer';
  return 'Expense';
}

function typeFlow(type: TransactionLinkSearchRow['type']) {
  if (type === 'income') return moneyFlow.income;
  if (type === 'transfer') return moneyFlow.transfer;
  return moneyFlow.expense;
}

function TypeBadge({ type }: { type: TransactionLinkSearchRow['type'] }) {
  const flow = typeFlow(type);
  return (
    <View
      style={[
        badgeStyles.badge,
        { backgroundColor: flow.soft, borderColor: flow.border },
      ]}
    >
      <Text style={[badgeStyles.text, { color: flow.solid }]}>
        {typeLabel(type)}
      </Text>
    </View>
  );
}

export function TransactionLinkSearchOverlay({
  visible,
  onDismiss,
  onSelect,
  search,
  currencySymbol,
  dateDisplayFormat,
  amountDisplayFormat,
}: TransactionLinkSearchOverlayProps) {
  const { height: windowHeight } = useWindowDimensions();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<TransactionLinkSearchRow[]>([]);
  const [loading, setLoading] = useState(false);

  const listMaxHeight = useMemo(
    () => selectSheetListMaxHeight(results.length, windowHeight),
    [results.length, windowHeight],
  );

  useEffect(() => {
    if (!visible) {
      setQuery('');
      setResults([]);
      return;
    }

    let cancelled = false;
    setLoading(true);
    (async () => {
      try {
        const rows = await search(query);
        if (!cancelled) setResults(rows);
      } catch {
        if (!cancelled) setResults([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [visible, query, search]);

  return (
    <CenteredOverlay
      visible={visible}
      onDismiss={onDismiss}
      bodyStyle={selectSheetStyles.sheet}
      motionVariant="sheet"
    >
      <Text style={[selectSheetStyles.sheetTitle, badgeStyles.sheetTitle]}>
        Link to another transaction
      </Text>
      <Text style={selectSheetStyles.sheetHint}>
        Search by T-id, date, amount, remarks, tags, mode, or payee
      </Text>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Search…"
        placeholderTextColor={colors.textMuted}
        style={fieldStyles.sheetSearch}
        autoCorrect={false}
        autoCapitalize="none"
      />
      {loading ? (
        <View style={selectSheetStyles.loading}>
          <LoadingSpinner />
        </View>
      ) : (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          nestedScrollEnabled
          showsVerticalScrollIndicator
          removeClippedSubviews={false}
          style={[
            selectSheetStyles.sheetList,
            selectSheetStyles.sheetListBleed,
            { maxHeight: listMaxHeight },
          ]}
          contentContainerStyle={selectSheetStyles.sheetListContent}
        >
          {results.map((row) => {
            const label = formatTransactionLinkLabel(
              row,
              currencySymbol,
              amountDisplayFormat,
              dateDisplayFormat,
            );
            return (
              <SelectSheetRow
                key={row.id}
                label={label}
                selected={false}
                numberOfLines={2}
                accessibilityLabel={`${label}, ${typeLabel(row.type)}`}
                trailing={<TypeBadge type={row.type} />}
                onPress={() => {
                  onSelect(row);
                  onDismiss();
                }}
              />
            );
          })}
          {!loading && results.length === 0 ? (
            <Text style={selectSheetStyles.emptySearch}>
              No matching transactions
            </Text>
          ) : null}
        </ScrollView>
      )}
    </CenteredOverlay>
  );
}

const badgeStyles = StyleSheet.create({
  sheetTitle: {
    marginBottom: space[4],
  },
  badge: {
    paddingHorizontal: space[8],
    paddingVertical: space[2],
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  text: {
    fontFamily: fonts.bold,
    fontSize: fontSize['2xs'],
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
});
