import { StyleSheet, Text, View } from 'react-native';

import type { SmsParseCaution, SmsParseCautionKind } from '@/domain/sms';
import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

type SmsParseCautionStripProps = {
  cautions: readonly SmsParseCaution[];
  excludeKinds?: readonly SmsParseCautionKind[];
};

type CautionChrome = {
  pill: object;
  label: object;
};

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
      {visible.map((caution) => {
        const chrome = cautionChrome(caution.kind);
        return (
          <View key={caution.kind} style={[styles.pill, chrome.pill]}>
            <Text style={[styles.label, chrome.label]} numberOfLines={1}>
              {caution.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

function cautionChrome(kind: SmsParseCautionKind): CautionChrome {
  switch (kind) {
    case 'possibleDuplicate':
      return { pill: styles.pillDup, label: styles.labelDup };
    case 'dateFarFromReceived':
      return { pill: styles.pillWarn, label: styles.labelWarn };
    case 'dateSourceMessage':
      return { pill: styles.pillMessage, label: styles.labelMessage };
    case 'dateSourceReceived':
      return { pill: styles.pillArrival, label: styles.labelArrival };
    default:
      return { pill: styles.pillNeutral, label: styles.labelNeutral };
  }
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
    fontSize: fontSize.base,
    lineHeight: fontSize.base + 4,
    color: colors.primaryBright,
  },
  labelArrival: {
    fontSize: fontSize.base,
    lineHeight: fontSize.base + 4,
    color: colors.textMuted,
  },
  labelNeutral: {
    color: colors.textSoft,
  },
});
