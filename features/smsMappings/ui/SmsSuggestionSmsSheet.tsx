/**
 * “N SMS” popup — the saved SMS transactions behind one analysed word,
 * with the labels they were saved with.
 */

import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { Button } from '@/ui/components/Button';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import {
  OverlaySheetFooter,
  selectSheetStyles,
} from '@/ui/components/selectSheetStyles';
import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

import type { SmsNameLookup, SmsWordView } from './smsSuggestionsModel';

type Props = {
  visible: boolean;
  view: SmsWordView | null;
  resolveName: SmsNameLookup;
  onDismiss: () => void;
};

function LabelLine({ label, value }: { label: string; value: string }) {
  return (
    <Text style={styles.labelLine}>
      <Text style={styles.labelKey}>{label}: </Text>
      {value}
    </Text>
  );
}

export function SmsSuggestionSmsSheet({
  visible,
  view,
  resolveName,
  onDismiss,
}: Props) {
  const { height } = useWindowDimensions();
  const maxBodyHeight = Math.round(height * 0.6);

  return (
    <CenteredOverlay
      visible={visible && view != null}
      onDismiss={onDismiss}
      bodyStyle={selectSheetStyles.sheet}
      footer={
        <OverlaySheetFooter>
          <Button variant="secondary" label="Close" onPress={onDismiss} />
        </OverlaySheetFooter>
      }
    >
      {view ? (
        <>
          <Text style={selectSheetStyles.sheetTitle}>
            {view.word.word.toUpperCase()} · {view.word.count} SMS
          </Text>
          <Text style={styles.hint}>
            Transactions already saved from SMS that contain this word.
          </Text>
          <ScrollView
            style={{ maxHeight: maxBodyHeight }}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
          >
            {view.word.rows.map((row) => (
              <View key={row.transactionId} style={styles.row}>
                <Text style={styles.body}>{row.body ?? '—'}</Text>
                <LabelLine
                  label="Category"
                  value={row.categoryId ? resolveName(row.categoryId) : '—'}
                />
                <LabelLine
                  label="Subcategory"
                  value={
                    row.subcategoryId ? resolveName(row.subcategoryId) : '—'
                  }
                />
                <LabelLine
                  label="Payee"
                  value={row.payeeId ? resolveName(row.payeeId) : '—'}
                />
              </View>
            ))}
          </ScrollView>
        </>
      ) : null}
    </CenteredOverlay>
  );
}

const styles = StyleSheet.create({
  hint: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    marginBottom: space[10],
  },
  list: {
    gap: space[10],
    paddingBottom: space[4],
  },
  row: {
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    borderRadius: radii.sm,
    padding: space[10],
    gap: space[2],
  },
  body: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.textSoft,
    marginBottom: space[4],
  },
  labelLine: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textPrimary,
  },
  labelKey: {
    fontFamily: fonts.semibold,
    color: colors.textMuted,
  },
});
