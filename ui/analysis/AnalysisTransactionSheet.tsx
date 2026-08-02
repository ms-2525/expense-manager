import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

type Props = {
  visible: boolean;
  title: string;
  subtitle: string;
  transactions: { title: string; sub?: string; amt: number; date?: string }[];
  onClose: () => void;
};

export function AnalysisTransactionSheet({ visible, title, subtitle, transactions, onClose }: Props) {
  if (!visible) return null;
  return (
    <View style={styles.backdrop}>
      <View style={styles.sheet}>
        <View style={styles.handle} />
        <View style={styles.head}>
          <Text style={styles.sheetTitle}>{title}</Text>
          <Text style={styles.sheetSub}>{subtitle}</Text>
        </View>
        <View style={styles.body}>
          {transactions.length === 0 ? (
            <Text style={styles.empty}>No transactions found for this selection.</Text>
          ) : (
            transactions.map((t, i) => (
              <View key={i} style={[styles.row, i < transactions.length - 1 && styles.rowBorder]}>
                <View style={styles.rowMeta}>
                  <Text style={styles.rowTitle}>{t.title}</Text>
                  {t.sub ? <Text style={styles.rowSub}>{t.sub}{t.date ? ` · ${t.date}` : ''}</Text> : null}
                </View>
                <Text style={[styles.rowAmt, { color: t.amt < 0 ? colors.moneyNegative : colors.moneyPositive }]}>
                  {t.amt < 0 ? '−₹' : '+₹'}{Math.abs(t.amt).toLocaleString('en-IN')}
                </Text>
              </View>
            ))
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.dialogBackdrop,
    zIndex: 20,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.backgroundElevated,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: colors.strokeStrong,
    maxHeight: '62%',
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 999,
    backgroundColor: colors.strokeStrong,
    alignSelf: 'center',
    marginTop: space[10],
    marginBottom: space[6],
  },
  head: {
    paddingHorizontal: space[16],
    paddingBottom: space[10],
    borderBottomWidth: 1,
    borderBottomColor: colors.stroke,
  },
  sheetTitle: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.textPrimary,
  },
  sheetSub: {
    fontFamily: fonts.regular,
    fontSize: fontSize['2xs'],
    color: colors.textMuted,
    marginTop: space[4],
  },
  body: {
    padding: space[16],
  },
  empty: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    textAlign: 'center',
    paddingVertical: space[24],
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: space[12],
    gap: space[10],
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.stroke,
  },
  rowMeta: {
    flex: 1,
  },
  rowTitle: {
    fontFamily: fonts.bold,
    fontSize: fontSize.md,
    color: colors.textPrimary,
  },
  rowSub: {
    fontFamily: fonts.regular,
    fontSize: fontSize['2xs'],
    color: colors.textMuted,
    marginTop: 2,
  },
  rowAmt: {
    fontFamily: fonts.extrabold,
    fontSize: fontSize.md,
  },
});
