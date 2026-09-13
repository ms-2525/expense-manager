/**
 * New suggestion card — word + match preview, one well per field, the
 * values Add mapping would prefill, and the Add CTA.
 */

import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/ui/components/Button';
import { GradientSurface } from '@/ui/components/GradientSurface';
import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

import { SmsCountButton } from './SmsCountButton';
import { SmsFieldMixList } from './SmsFieldMixList';
import type { SmsFieldView, SmsWordView } from './smsSuggestionsModel';

type Props = {
  view: SmsWordView;
  onOpenSms: () => void;
  onAdd: () => void;
};

const MARK_LABEL: Record<SmsFieldView['status'], string> = {
  always: 'always',
  mixed: 'mixed',
  empty: 'none',
};

function markColor(status: SmsFieldView['status']): string {
  if (status === 'always') return colors.moneyPositive;
  if (status === 'mixed') return colors.btnWarningLabel;
  return colors.textMuted;
}

function FieldWell({
  label,
  field,
  title,
}: {
  label: string;
  field: SmsFieldView;
  title: string;
}) {
  const value =
    field.valueLabel ?? (field.status === 'mixed' ? 'mixed' : '—');
  return (
    <View style={styles.well}>
      <View style={styles.wellTop}>
        <Text style={styles.wellLabel}>{label}</Text>
        <Text style={[styles.wellMark, { color: markColor(field.status) }]}>
          {MARK_LABEL[field.status]}
        </Text>
      </View>
      <Text style={styles.wellValue}>{value}</Text>
      {field.status === 'mixed' ? (
        <SmsFieldMixList items={field.mix} title={title} />
      ) : null}
    </View>
  );
}

function WouldFillLine({ label, value }: { label: string; value: string | null }) {
  return (
    <Text style={styles.wouldLine}>
      <Text style={styles.wouldLabel}>{label}: </Text>
      {value ?? '—'}
    </Text>
  );
}

export function SmsSuggestionCard({ view, onOpenSms, onAdd }: Props) {
  const titleBase = view.word.word.toUpperCase();
  return (
    <GradientSurface variant="custom" borderRadius={radii.md} style={styles.card}>
      <View style={styles.top}>
        <View style={styles.topStory}>
          <Text style={styles.word}>{titleBase}</Text>
          <Text style={styles.match}>{view.word.match}</Text>
        </View>
        <SmsCountButton count={view.word.count} onPress={onOpenSms} />
      </View>

      <View style={styles.wells}>
        <FieldWell
          label="Category"
          field={view.category}
          title={`Category · ${titleBase}`}
        />
        <FieldWell
          label="Subcategory"
          field={view.subcategory}
          title={`Subcategory · ${titleBase}`}
        />
        <FieldWell label="Payee" field={view.payee} title={`Payee · ${titleBase}`} />
      </View>

      <View style={styles.would}>
        <Text style={styles.wouldTitle}>Would fill</Text>
        <WouldFillLine label="Category" value={view.wouldFill.category} />
        <WouldFillLine label="Subcategory" value={view.wouldFill.subcategory} />
        <WouldFillLine label="Payee" value={view.wouldFill.payee} />
      </View>

      <Button variant="success" label="Add mapping" onPress={onAdd} />
    </GradientSurface>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: space[12],
    gap: space[10],
  },
  top: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: space[10],
  },
  topStory: {
    flex: 1,
    minWidth: 0,
  },
  word: {
    fontFamily: fonts.bold,
    fontSize: fontSize.lg,
    color: colors.textPrimary,
  },
  match: {
    marginTop: space[2],
    fontFamily: fonts.bold,
    fontSize: fontSize.xs,
    color: colors.accentPurple,
  },
  wells: {
    gap: space[8],
  },
  well: {
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    borderRadius: radii.sm,
    paddingVertical: space[8],
    paddingHorizontal: space[10],
    backgroundColor: colors.backgroundElevated,
  },
  wellTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[8],
  },
  wellLabel: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    textTransform: 'uppercase',
  },
  wellMark: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xs,
  },
  wellValue: {
    marginTop: space[2],
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
    color: colors.textPrimary,
  },
  would: {
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceAlt,
    paddingVertical: space[8],
    paddingHorizontal: space[10],
    gap: space[2],
  },
  wouldTitle: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    textTransform: 'uppercase',
  },
  wouldLine: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textPrimary,
  },
  wouldLabel: {
    fontFamily: fonts.semibold,
    color: colors.textMuted,
  },
});
