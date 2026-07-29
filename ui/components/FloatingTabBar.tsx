import { Ionicons } from '@expo/vector-icons';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fonts, fontSize, layout, space } from '@/ui/theme/tokens';

/** Face min-height + 3D shelf (paddingBottom: 3). */
export const FLOATING_TAB_BAR_HEIGHT = 49;

const ICON_SIZE = 18;
const PILL_RADIUS = 9999;
/** Comfortable air under last scroll content above the pills (Option A / M). */
const SCROLL_AIR = space[20];

/**
 * Bottom padding for scroll content so the last item clears the floating pills.
 * Use on Home / Settings (and any tab root) `contentContainerStyle.paddingBottom`.
 * Do **not** shrink the whole scene with a fixed empty strip.
 */
export function useTabBarScrollPadding(): number {
  const insets = useSafeAreaInsets();
  const bottomLift = Math.max(
    insets.bottom - layout.extraBottomPadding,
    Platform.OS === 'android' ? 10 : 8,
  );
  return FLOATING_TAB_BAR_HEIGHT + SCROLL_AIR + bottomLift;
}

type TabIconPair = {
  active: keyof typeof Ionicons.glyphMap;
  inactive: keyof typeof Ionicons.glyphMap;
  label: string;
};

/**
 * Only these tabs appear (Home · Settings · CC Tracker later).
 * Legacy/hidden routes (e.g. accounts → Masters) are never shown.
 */
const TAB_BAR_ITEMS: Record<string, TabIconPair> = {
  index: {
    active: 'home',
    inactive: 'home-outline',
    label: 'Home',
  },
  settings: {
    active: 'settings',
    inactive: 'settings-outline',
    label: 'Settings',
  },
  // Future: 'cc-tracker': { active: 'card', inactive: 'card-outline', label: 'CC Tracker' },
};

function tabBarItem(routeName: string) {
  return TAB_BAR_ITEMS[routeName] ?? null;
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
        href?: string | null;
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
 * Free-floating nav pills only — no tray / bar / background container.
 * Home left · Settings right (space-between). Always fixed over content.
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
      {state.routes.map((route, index) => {
        const item = tabBarItem(route.name);
        if (!item) return null;

        const focused = state.index === index;
        const { options } = descriptors[route.key];
        if (options.href === null) return null;

        const label =
          typeof options.tabBarLabel === 'string'
            ? options.tabBarLabel
            : typeof options.title === 'string'
              ? options.title
              : item.label;

        const color = focused ? colors.primaryBright : colors.primary;
        const iconName = focused ? item.active : item.inactive;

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
            accessibilityLabel={options.tabBarAccessibilityLabel ?? item.label}
            onPress={onPress}
            onLongPress={onLongPress}
            style={({ pressed }) => [
              styles.pillOuter,
              focused && styles.pillOuterFocused,
              pressed && styles.pillPressed,
            ]}
          >
            <View
              style={[styles.pillFace, focused && styles.pillFaceFocused]}
              collapsable={false}
            >
              <View style={styles.pillHighlight} pointerEvents="none" />
              <Ionicons name={iconName} size={ICON_SIZE} color={color} />
              <Text
                style={[
                  styles.label,
                  { color },
                  focused && styles.labelFocused,
                ]}
                numberOfLines={1}
              >
                {label}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  /** Transparent hit layer only — no visual container. */
  wrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: space[16],
    backgroundColor: 'transparent',
  },
  pillOuter: {
    borderRadius: PILL_RADIUS,
    backgroundColor: '#000000',
    paddingBottom: 3,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.55,
        shadowRadius: 14,
      },
      android: {
        elevation: 12,
      },
      default: {},
    }),
  },
  pillOuterFocused: {
    ...Platform.select({
      ios: {
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.45,
        shadowRadius: 12,
      },
      android: {
        elevation: 14,
      },
      default: {},
    }),
  },
  pillFace: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[8],
    minHeight: 46,
    paddingHorizontal: space[20],
    paddingVertical: space[10],
    borderRadius: PILL_RADIUS,
    backgroundColor: '#0b0d12',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.10)',
    borderTopColor: 'rgba(255, 255, 255, 0.18)',
    borderBottomColor: 'rgba(0, 0, 0, 0.85)',
    overflow: 'hidden',
  },
  pillFaceFocused: {
    backgroundColor: '#10141c',
    borderColor: 'rgba(61, 130, 255, 0.45)',
    borderTopColor: 'rgba(120, 170, 255, 0.35)',
    borderBottomColor: 'rgba(0, 0, 0, 0.9)',
  },
  pillHighlight: {
    position: 'absolute',
    top: 0,
    left: 12,
    right: 12,
    height: 1.5,
    borderRadius: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
  },
  pillPressed: {
    opacity: 0.88,
    transform: [{ translateY: 1 }],
  },
  label: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    lineHeight: fontSize.body,
    letterSpacing: 0.15,
  },
  labelFocused: {
    fontFamily: fonts.bold,
  },
});
