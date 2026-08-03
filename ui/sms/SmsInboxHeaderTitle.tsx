import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts, fontSize } from '@/ui/theme/tokens';

type SmsInboxHeaderTitleProps = {
  subtitle: string;
};

/** Native-stack header title + scope subtitle (PRD §5.2). */
export function SmsInboxHeaderTitle({ subtitle }: SmsInboxHeaderTitleProps) {
  return (
    <View style={styles.wrap}>
      <Text
        style={styles.title}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.6}
        ellipsizeMode="tail"
      >
        SMS inbox
      </Text>
      <Text
        style={styles.subtitle}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
        ellipsizeMode="tail"
      >
        {subtitle}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    minWidth: 0,
    width: '100%',
  },
  title: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.xl,
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    marginTop: 1,
  },
});
