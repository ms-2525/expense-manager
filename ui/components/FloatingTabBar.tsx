import { Ionicons } from '@expo/vector-icons';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fonts, fontSize, layout, radii, space } from '@/ui/theme/tokens';

/** Compact floating pill height (icons + labels, M density). */
export const FLOATING_TAB_BAR_HEIGHT = 56;

/** Base 20 + 15% → 23. Shared so all tabs match. */
const ICON_SIZE = Math.round(20 * 1.15);

/**
 * Icon per route name. Add a key when you add a Tabs.Screen —
 * items auto-share equal width (flex layout, not fixed x/y).
 */
const ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  index: 'home-outline',
  accounts: 'wallet-outline',
  settings: 'settings-outline',
};

function iconForRoute(routeName: string): keyof typeof Ionicons.glyphMap {
  return ICONS[routeName] ?? 'ellipse-outline';
}

/** Minimal props shape from Expo Router's tab bar renderer. */
export type FloatingTabBarProps = {
  state: {
    index: number;
    routes: Array<{ key: string; name: string; params?: object }>;
  };
  descriptors: Record<
    string,
    {
      options: {
        title?: string;
        tabBarLabel?:
          | string
          | ((props: {
              focused: boolean;
              color: string;
              position: string;
              children: string;
            }) => React.ReactNode);
        tabBarAccessibilityLabel?: string;
      };
    }
  >;
  navigation: {
    emit: (event: {
      type: string;
      target?: string;
      canPreventDefault?: boolean;
    }) => { defaultPrevented: boolean };
    navigate: (name: string, params?: object) => void;
  };
};

/**
 * Apple-style floating tab bar.
 * Equal flex slots per route — new tabs reflow automatically (no fixed x/y).
 */
export function FloatingTabBar({
  state,
  descriptors,
  navigation,
}: FloatingTabBarProps) {
  const insets = useSafeAreaInsets();
  const bottomOffset = Math.max(
    insets.bottom - layout.extraBottomPadding,
    Platform.OS === 'android' ? 10 : 8,
  );

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrap, { paddingBottom: bottomOffset }]}
    >
      <View style={styles.pill}>
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const { options } = descriptors[route.key];
          const label =
            typeof options.tabBarLabel === 'string'
              ? options.tabBarLabel
              : typeof options.title === 'string'
                ? options.title
                : route.name;

          const color = focused ? colors.primary : colors.textMuted;

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!focused && !event.defaultPrevented) {
              navigation.navigate(route.name, route.params);
            }
          };

          const onLongPress = () => {
            navigation.emit({
              type: 'tabLongPress',
              target: route.key,
            });
          };

          return (
            <Pressable
              key={route.key}
              accessibilityRole="button"
              accessibilityState={focused ? { selected: true } : {}}
              accessibilityLabel={options.tabBarAccessibilityLabel}
              onPress={onPress}
              onLongPress={onLongPress}
              style={({ pressed }) => [styles.item, pressed && styles.itemPressed]}
            >
              <View style={styles.itemContent}>
                <Ionicons
                  name={iconForRoute(route.name)}
                  size={ICON_SIZE}
                  color={color}
                />
                <Text
                  style={[styles.label, { color }, focused && styles.labelFocused]}
                  numberOfLines={1}
                >
                  {label}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    // Narrow side gutters so the pill can stretch toward the screen edges.
    paddingHorizontal: space[10],
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
    height: FLOATING_TAB_BAR_HEIGHT,
    width: '100%',
    // Use full width of the wrap (no artificial cap).
    maxWidth: undefined,
    // Extra inset inside the rounded ends so icons don’t hug the curve.
    paddingHorizontal: space[14],
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.strokeStrong,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: space[8] },
        shadowOpacity: 0.35,
        shadowRadius: space[16],
      },
      android: {
        elevation: 10,
      },
      default: {},
    }),
  },
  /**
   * Equal width slots: each tab gets flex:1 so 2, 3, or N items
   * share the bar evenly (Power Apps–style relative layout).
   */
  item: {
    flex: 1,
    minWidth: 0,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemContent: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[2],
  },
  itemPressed: {
    opacity: 0.75,
  },
  label: {
    fontFamily: fonts.medium,
    fontSize: fontSize.xs,
    lineHeight: fontSize.sm,
    textAlign: 'center',
  },
  labelFocused: {
    fontFamily: fonts.semibold,
  },
});
