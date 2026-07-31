import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, layout, space } from '@/ui/theme/tokens';

const BTN = 32;

type LedgerScrollToTopProps = {
  visible: boolean;
  onPress: () => void;
};

export function LedgerScrollToTop({ visible, onPress }: LedgerScrollToTopProps) {
  const insets = useSafeAreaInsets();
  if (!visible) return null;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Scroll to top"
      onPress={onPress}
      style={({ pressed }) => [
        styles.btn,
        { bottom: insets.bottom + space[10] },
        pressed && styles.pressed,
      ]}
    >
      <Ionicons name="chevron-up" size={16} color={colors.primaryBright} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    position: 'absolute',
    right: layout.screenHorizontalPadding + space[2],
    width: BTN,
    height: BTN,
    borderRadius: BTN / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: 'rgba(61, 130, 255, 0.45)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.28,
    shadowRadius: 4,
    elevation: 4,
  },
  pressed: {
    opacity: 0.82,
    transform: [{ scale: 0.96 }],
  },
});
