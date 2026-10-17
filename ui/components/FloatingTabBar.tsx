import { Ionicons } from '@expo/vector-icons';
import { Platform, StyleSheet, Text, View } from 'react-native';
import Animated, { LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppPressable } from '@/ui/components/AppPressable';
import { cardsTabBadgePaint } from '@/ui/components/cardsTabPendingBadge';

import {
  FLOATING_TAB_BAR_HEIGHT,
  resolvedBottomSafeInset,
  tabBarBottomLift,
  tabBarScrollPadding,
} from '@/ui/components/tabBarLayout';
import {
  TAB_BAR_PILL_BLACK,
  tabBarItemPaint,
} from '@/ui/components/tabBarPaint';
import { fadeSceneMotion } from '@/ui/motion';
import { motionDuration } from '@/ui/motion/tokens';
import { colors, fonts, fontSize, iconSize, radii, space } from '@/ui/theme/tokens';

/** Pill width layout — duration from global fade clock only. */
const PILL_LAYOUT = LinearTransition.duration(motionDuration.fade);
const labelMotion = fadeSceneMotion();

/** @deprecated Import from tabBarLayout — kept for existing imports. */
export { FLOATING_TAB_BAR_HEIGHT } from '@/ui/components/tabBarLayout';

const PILL_RADIUS = 9999;
const FACE_HEIGHT = 48;
/** Thin white light ring around the face (px). */
const RIM_PAD = 1.5;

/** Soft white light at the edge — separates black pills from navy canvas. */
const RIM_LIGHT = colors.whiteA28;
const RIM_LIGHT_ACTIVE = colors.whiteA40;
const BORDER_LIGHT = colors.whiteA22;
const BORDER_LIGHT_ACTIVE = colors.whiteA45;

/**
 * Bottom padding for scroll content so the last item clears the floating pills.
 * Use on Home / Settings (and any tab root) `contentContainerStyle.paddingBottom`.
 * Do **not** shrink the whole scene with a fixed empty strip.
 */
export function useTabBarScrollPadding(): number {
  const insets = useSafeAreaInsets();
  return tabBarScrollPadding(resolvedBottomSafeInset(insets.bottom));
}

type TabIconPair = {
  active: keyof typeof Ionicons.glyphMap;
  inactive: keyof typeof Ionicons.glyphMap;
  label: string;
};

/**
 * Visible tabs: Home · Transactions · Budget · Analysis · Cards · Settings.
 * Unknown route names are omitted from the bar.
 */
const TAB_BAR_ITEMS: Record<string, TabIconPair> = {
  index: {
    active: 'home',
    inactive: 'home-outline',
    label: 'Home',
  },
  transactions: {
    active: 'list',
    inactive: 'list-outline',
    label: 'Transactions',
  },
  budget: {
    active: 'calculator',
    inactive: 'calculator-outline',
    label: 'Budget',
  },
  analysis: {
    active: 'stats-chart',
    inactive: 'stats-chart-outline',
    label: 'Analysis',
  },
  cards: {
    active: 'card',
    inactive: 'card-outline',
    label: 'Cards',
  },
  settings: {
    active: 'settings',
    inactive: 'settings-outline',
    label: 'Settings',
  },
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
  /**
   * Unpaid last statements (Due soon + Overdue) on live cards and bill trackers.
   * 0 hides the circle.
   */
  cardsPendingCount?: number;
};

/**
 * Free-floating nav pills that sit *above* the canvas:
 * - White rim-light shell (edge catch-light, all tabs)
 * - Soft white outer glow + black drop shadow (lift)
 * - Inactive: blackish fill · Active: solid primary fill
 *
 * Layout: `space-evenly` so left gap ≈ gap between pills ≈ right gap.
 */
export function FloatingTabBar({
  state,
  descriptors,
  navigation,
  cardsPendingCount = 0,
}: FloatingTabBarProps) {
  const insets = useSafeAreaInsets();
  const bottomOffset = tabBarBottomLift(resolvedBottomSafeInset(insets.bottom));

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

        const paint = tabBarItemPaint(route.name, focused);
        const iconName = item.active;
        const pendingBadge =
          route.name === 'cards'
            ? cardsTabBadgePaint(item.label, cardsPendingCount)
            : null;

        return (
          <AppPressable
            key={route.key}
            accessibilityRole="button"
            accessibilityState={focused ? { selected: true } : {}}
            accessibilityLabel={
              pendingBadge?.accessibilityLabel ??
              options.tabBarAccessibilityLabel ??
              item.label
            }
            onPress={onPress}
            onLongPress={onLongPress}
            style={({ pressed }) => [
              styles.pillLift,
              focused && styles.pillLiftFocused,
              focused && { shadowColor: paint.accent },
              pressed && styles.pillPressed,
            ]}
          >
            {/*
              Rim shell = white light hugging the border (works on Android too;
              pure shadowColor white often vanishes on elevation-only platforms).
              layout= animates width when the active pill expands with its label.
            */}
            <Animated.View
              layout={PILL_LAYOUT}
              style={[styles.rimShell, focused && styles.rimShellFocused]}
              collapsable={false}
            >
              <Animated.View
                layout={PILL_LAYOUT}
                style={[
                  styles.pillFace,
                  focused ? styles.pillFaceFocused : styles.pillFaceCollapsed,
                  { backgroundColor: paint.faceFill },
                ]}
                collapsable={false}
              >
                <Ionicons name={iconName} size={iconSize.tab} color={paint.glyph} />
                {/* Active only: label. Inactive: icon-only chip. */}
                {focused ? (
                  <Animated.Text
                    entering={labelMotion.entering}
                    exiting={labelMotion.exiting}
                    style={[styles.label, { color: paint.glyph }]}
                    numberOfLines={1}
                  >
                    {label}
                  </Animated.Text>
                ) : null}
              </Animated.View>
            </Animated.View>
            {pendingBadge?.text ? (
              <View
                style={[
                  styles.pendingBadge,
                  pendingBadge.text.length === 1 && styles.pendingBadgeOne,
                ]}
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
              >
                <Text style={styles.pendingBadgeText}>{pendingBadge.text}</Text>
              </View>
            ) : null}
          </AppPressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-evenly',
    backgroundColor: 'transparent',
  },
  /**
   * Lift layer: white ambient glow (edge light spilling out) + black depth.
   * iOS can do both via soft white shadow; Android relies more on rim + elevation.
   */
  pillLift: {
    borderRadius: PILL_RADIUS,
    overflow: 'visible',
    ...Platform.select({
      ios: {
        // Soft white light flowing outward from the edge
        shadowColor: colors.onPrimaryLabel,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.35,
        shadowRadius: 10,
      },
      android: {
        elevation: 10,
        shadowColor: colors.onPrimaryLabel,
      },
      default: {},
    }),
  },
  pillLiftFocused: {
    ...Platform.select({
      ios: {
        shadowColor: colors.onPrimaryLabel,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.5,
        shadowRadius: 14,
      },
      android: {
        elevation: 12,
        shadowColor: colors.onPrimaryLabel,
      },
      default: {},
    }),
  },
  pillPressed: {
    opacity: 0.9,
    transform: [{ translateY: 1 }],
  },
  /** White light ring — the “glow coming out of the border”. */
  rimShell: {
    padding: RIM_PAD,
    borderRadius: PILL_RADIUS,
    backgroundColor: RIM_LIGHT,
    // Second, darker drop so the pill still casts a real shadow under the glow
    ...Platform.select({
      ios: {
        shadowColor: colors.shadow,
        shadowOffset: { width: 0, height: 5 },
        shadowOpacity: 0.45,
        shadowRadius: 8,
      },
      android: {
        // elevation lives on parent; keep shell flat to avoid double blockiness
      },
      default: {},
    }),
  },
  rimShellFocused: {
    backgroundColor: RIM_LIGHT_ACTIVE,
  },
  /** Shared face chrome. */
  pillFace: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[8],
    height: FACE_HEIGHT,
    borderRadius: PILL_RADIUS,
    borderWidth: 1,
    overflow: 'hidden',
  },
  /** Inactive: blackish icon-only chip (square-ish padding). */
  pillFaceCollapsed: {
    backgroundColor: TAB_BAR_PILL_BLACK,
    borderColor: BORDER_LIGHT,
    width: FACE_HEIGHT,
    minWidth: FACE_HEIGHT,
    paddingHorizontal: 0,
  },
  /** Active: coloured fill from `tabBarItemPaint` + icon + label. */
  pillFaceFocused: {
    backgroundColor: colors.accentBlue,
    borderColor: BORDER_LIGHT_ACTIVE,
    minWidth: 48,
    paddingHorizontal: space[20],
  },
  label: {
    fontFamily: fonts.extrabold,
    fontSize: fontSize.base,
    lineHeight: fontSize.lg,
    letterSpacing: 0.35,
    fontWeight: '800',
  },
  /**
   * Approved preview: red circle, white number, shifted right and down
   * so it sits on the Cards pill (half on the curve, a little lower).
   */
  pendingBadge: {
    position: 'absolute',
    top: space[12],
    right: -space[4],
    zIndex: 3,
    minWidth: space[20],
    height: space[20],
    paddingHorizontal: space[4],
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accentRed,
    borderWidth: space[2],
    borderColor: colors.background,
  },
  pendingBadgeOne: {
    width: space[20],
    paddingHorizontal: 0,
  },
  pendingBadgeText: {
    fontFamily: fonts.extrabold,
    fontSize: fontSize.sm,
    lineHeight: fontSize.sm,
    color: colors.onPrimaryLabel,
    textAlign: 'center',
    includeFontPadding: false,
  },
});
