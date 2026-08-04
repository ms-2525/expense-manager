/**
 * `react-native-keyboard-aware-scroll-view` on Android rebuilds
 * contentContainerStyle as:
 *   paddingBottom: (contentContainerStyle.paddingBottom || 0) + keyboardSpace
 * and appends that object last (wins in RN style arrays).
 *
 * When callers pass a style *array* or a StyleSheet registry id, `.paddingBottom`
 * is undefined → the library forces paddingBottom: 0 and wipes Screen / list end
 * insets (cashback account picker sat flush on the gesture bar).
 */
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

export function flattenKeyboardAwareContentStyle(
  style: StyleProp<ViewStyle> | undefined,
): ViewStyle | undefined {
  if (style == null) return undefined;
  if (Array.isArray(style) && style.every((entry) => entry == null)) {
    return undefined;
  }
  return StyleSheet.flatten(style) as ViewStyle;
}
