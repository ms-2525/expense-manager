import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { GradientSurface } from '@/ui/components/GradientSurface';
import { MoneyText } from '@/ui/components/MoneyText';
import { Subtext } from '@/ui/components/Subtext';
import { colors, fonts, fontSize, space, textStyles } from '@/ui/theme/tokens';

type Props = {
  visible: boolean;
  title: string;
  subtitle: string;
  currencySymbol: string;
  amountDisplayFormat: string;
  transactions: { title: string; sub?: string; amt: number }[];
  onClose: () => void;
};

export function AnalysisTransactionSheet({
  visible, title, subtitle, currencySymbol, amountDisplayFormat, transactions, onClose,
}: Props) {
  return (
    <CenteredOverlay
      visible={visible}
      onDismiss={onClose}
      motionVariant="sheet"
    >
      <Text style={selectSheetStyles.sheetTitle}>{title}</Text>
      <Subtext>{subtitle}</Subtext>

      <View style={selectSheetStyles.listGap}>
        {transactions.length === 0 ? (
          <Text style={selectSheetStyles.emptyText}>No transactions found for this selection.</Text>
        ) : (
          transactions.map((t, i) => (
            <View key={i} style={[selectSheetStyles.txnRow, i < transactions.length - 1 && selectSheetStyles.txnBorder]}>
              <View style={selectSheetStyles.txnMeta}>
                <Text style={selectSheetStyles.txnTitle}>{t.title || '—'}</Text>
                {t.sub ? <Subtext>{t.sub}</Subtext> : null}
              </View>
              <MoneyText
                minor={t.amt}
                currencySymbol={currencySymbol}
                amountDisplayFormat={amountDisplayFormat as any}
                size="md"
                numberOfLines={1}
              />
            </View>
          ))
        )}
      </View>
    </CenteredOverlay>
  );
}

const selectSheetStyles = StyleSheet.create({
  sheetTitle: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xl,
    color: colors.textPrimary,
    marginBottom: space[4],
  },
  listGap: { marginTop: space[12], gap: 0 },
  emptyText: {
    fontFamily: fonts.regular,
    fontSize: fontSize.base,
    color: colors.textMuted,
    textAlign: 'center',
    paddingVertical: space[24],
  },
  txnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: space[12],
    gap: space[10],
  },
  txnBorder: { borderBottomWidth: 1, borderBottomColor: colors.stroke },
  txnMeta: { flex: 1, minWidth: 0 },
  txnTitle: {
    fontFamily: fonts.bold,
    fontSize: fontSize.base,
    color: colors.textPrimary,
    marginBottom: 2,
  },
});
