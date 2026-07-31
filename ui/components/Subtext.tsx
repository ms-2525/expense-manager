/**
 * App-wide title + subtext pair (category name + “N subcategories”, etc.).
 * Sizes: title 15 (`titleAboveSubtext`), subtext 12 (`subtext`).
 */

import { Text, type StyleProp, type TextProps, type TextStyle } from 'react-native';

import { textStyles } from '@/ui/theme/tokens';

export type SubtextProps = TextProps & {
  style?: StyleProp<TextStyle>;
};

export function Subtext({ style, ...rest }: SubtextProps) {
  return <Text {...rest} style={[textStyles.subtext, style]} />;
}

/** Primary line when a subtext line sits under it. */
export function TitleAboveSubtext({ style, ...rest }: SubtextProps) {
  return <Text {...rest} style={[textStyles.titleAboveSubtext, style]} />;
}
