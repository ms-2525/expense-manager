/**
 * “Expense keywords (10)” / “HDFC Savings (3)” — shared title + muted count.
 */

import { Text, type StyleProp, type TextStyle } from 'react-native';

import { smsHelperText } from '@/ui/sms/smsHelperStyles';

type SmsTitleWithCountProps = {
  title: string;
  /** Number or loading placeholder (e.g. "…"). */
  count: number | string;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
};

export function SmsTitleWithCount({
  title,
  count,
  style,
  numberOfLines = 1,
}: SmsTitleWithCountProps) {
  return (
    <Text style={[smsHelperText.title, style]} numberOfLines={numberOfLines}>
      {title}
      <Text style={smsHelperText.titleMeta}> ({count})</Text>
    </Text>
  );
}
