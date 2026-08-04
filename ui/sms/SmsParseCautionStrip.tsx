import { StyleSheet, Text, View } from 'react-native';

import type { SmsParseCaution, SmsParseCautionKind } from '@/domain/sms';
import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

type SmsParseCautionStripProps = {
  cautions: readonly SmsParseCaution[];
  excludeKinds?: readonly SmsParseCautionKind[];
};

function pillStyle(kind: SmsParseCaution['kind']) {
  switch (kind) {
    case 'possibleDuplicate':
      return styles.pillDup;
    case 'dateFarFromReceived':
      return styles.pillWarn;
    case 'dateSourceMessage':
      return styles.pillMessage;
    case 'dateSourceReceived':
      return styles.pillArrival;
    default:
      return styles.pillNeutral;
  }
}

function labelStyle(kind: SmsParseCaution['kind']) {
  switch (kind) {
    case 'possibleDuplicate':
      return styles.labelDup;
    case 'dateFarFromReceived':
      return styles.labelWarn;
    case 'dateSourceMessage':
      return styles.labelMessage;
    case 'dateSourceReceived':
      return styles.labelArrival;
    default:
      return styles.labelNeutral;
  }
}

/** Compact badges for SMS parse cautions — inbox card and Add form. */
export function SmsParseCautionStrip({
  cautions,
  excludeKinds = [],
}: SmsParseCautionStripProps) {
  const excluded = new Set(excludeKinds);
  const visible = cautions.filter((caution) => !excluded.has(caution.kind));
  if (visible.length === 0) return null;

  return (
    <View style={styles.row} accessibilityRole="text">
      {visible.map((caution) => (
        <View key={caution.kind} style={[styles.pill, pillStyle(caution.kind)]}>
          <Text
            style={[styles.label, labelStyle(caution.kind)]}
            numberOfLines={1}
          >
            {caution.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space[4],
  },
  pill: {
    borderRadius: radii.pill,
    paddingHorizontal: space[8],
    paddingVertical: 2,
    maxWidth: '100%',
    borderWidth: 1,
  },
  pillDup: {
    backgroundColor: colors.accentPurpleSoft,
    borderColor: 'rgba(192, 132, 252, 0.35)',
  },
  pillWarn: {
    backgroundColor: 'rgba(251, 191, 36, 0.12)',
    borderColor: 'rgba(251, 191, 36, 0.35)',
  },
  pillMessage: {
    backgroundColor: colors.primarySoft,
    borderColor: 'rgba(28, 108, 255, 0.35)',
  },
  pillArrival: {
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderColor: colors.strokeStrong,
  },
  pillNeutral: {
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderColor: colors.strokeStrong,
  },
  label: {
    fontFamily: fonts.medium,
    fontSize: fontSize.xs,
    color: colors.textSoft,
  },
  labelDup: {
    color: colors.accentPurple,
  },
  labelWarn: {
    color: colors.btnWarningLabel,
  },
  labelMessage: {
    color: colors.primaryBright,
  },
  labelArrival: {
    color: colors.textMuted,
  },
  labelNeutral: {
    color: colors.textSoft,
  },
});
