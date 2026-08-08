/**
 * Guards the Android KeyboardAwareScrollView paddingBottom wipe:
 * library does `(style.paddingBottom || 0) + keyboardSpace` and appends last.
 * Arrays / StyleSheet IDs → undefined → padding forced to 0.
 */

import { StyleSheet } from 'react-native';

import { flattenKeyboardAwareContentStyle } from '@/ui/components/flattenKeyboardAwareContentStyle';
import { layout, space } from '@/ui/theme/tokens';

describe('flattenKeyboardAwareContentStyle', () => {
  it('preserves paddingBottom from a Screen-style array (Android KASV path)', () => {
    const scrollContent = StyleSheet.create({
      base: {
        flexGrow: 1,
        paddingHorizontal: layout.screenHorizontalPadding,
        paddingBottom: space[32],
      },
    }).base;
    const extra = { paddingBottom: space[72] };

    const flat = flattenKeyboardAwareContentStyle([scrollContent, extra]);

    expect(flat?.paddingBottom).toBe(space[72]);
    // Mimic the library: read paddingBottom off the object we hand it.
    // ViewStyle.paddingBottom is string | number | AnimatedNode — narrow for the sum.
    const rawPad = (flat || {}).paddingBottom;
    const padNum = typeof rawPad === 'number' ? rawPad : 0;
    const libraryPadding = padNum + /* keyboardSpace */ 0;
    expect(libraryPadding).toBe(space[72]);
  });

  it('does not let an array-shaped style read as paddingBottom 0', () => {
    const styles = StyleSheet.create({
      pad: { paddingBottom: space[32] },
    });
    const asArray = [styles.pad];
    // Raw array: what Screen used to pass — library would see undefined.
    expect((asArray as { paddingBottom?: number }).paddingBottom).toBeUndefined();
    expect(flattenKeyboardAwareContentStyle(asArray)?.paddingBottom).toBe(
      space[32],
    );
  });
});
