import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

type SmsDateSourceBadgeProps = {
  dateSource: 'message' | 'received';
};

/** Whether the transaction date came from SMS text or device arrival time. */
export function SmsDateSourceBadge({ dateSource }: SmsDateSourceBadgeProps) {
  const fromMessage = dateSource === 'message';

  return (
    <View
      style={[
        styles.badge,
        fromMessage ? styles.fromMessage : styles.fromArrival,
      ]}
    >
      <Text
        style={[
          styles.label,
          fromMessage ? styles.labelMessage : styles.labelArrival,
        ]}
      >
        {fromMessage ? 'In message' : 'Arrived'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    marginTop: space[4],
    paddingHorizontal: space[6],
    paddingVertical: 2,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignSelf: 'flex-end',
  },
  fromMessage: {
    backgroundColor: colors.primarySoft,
    borderColor: 'rgba(28, 108, 255, 0.35)',
  },
  fromArrival: {
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderColor: colors.strokeStrong,
  },
  label: {
    fontFamily: fonts.extrabold,
    fontSize: fontSize['2xs'],
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  labelMessage: {
    color: colors.primaryBright,
  },
  labelArrival: {
    color: colors.textMuted,
  },
});
