/**
 * Diagonal card fill via expo-linear-gradient (library-first; PRD §5.8 / §28).
 * Tokens: `cardGradients` in ui/theme/tokens.
 *
 * If the native module is missing (stale dev client), falls back to a solid fill
 * so the app does not crash — rebuild with `npx expo run:android` for real gradients.
 */

import { LinearGradient } from 'expo-linear-gradient';
import { type ReactNode } from 'react';
import {
  StyleSheet,
  View,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from 'react-native';

import { hasNativeLinearGradient } from '@/ui/components/hasNativeLinearGradient';
import {
  cardGradients,
  radii,
  type CardGradientVariant,
} from '@/ui/theme/tokens';

export type GradientSurfaceProps = ViewProps & {
  children?: ReactNode;
  /** custom = user rows; system = Others / system types; surface = panels */
  variant?: CardGradientVariant;
  style?: StyleProp<ViewStyle>;
  /** Override default card radius (e.g. compact sub-rows use radii.md). */
  borderRadius?: number;
  /** Override default 1.5 border width. */
  borderWidth?: number;
};

/**
 * Shared elevated surface with prototype-style navy (or system slate) gradient.
 * Drop-in where a card previously used solid `colors.surface` / manage row tints.
 */
export function GradientSurface({
  children,
  variant = 'custom',
  style,
  borderRadius = radii.card,
  borderWidth = 1.5,
  ...rest
}: GradientSurfaceProps) {
  const g = cardGradients[variant];
  const shell = [
    {
      borderRadius,
      borderWidth,
      borderColor: g.borderColor,
    },
    styles.overflow,
    style,
  ];

  if (!hasNativeLinearGradient()) {
    return (
      <View
        style={[shell, { backgroundColor: g.colors[1] }]}
        {...rest}
      >
        {children}
      </View>
    );
  }

  return (
    <LinearGradient
      colors={[g.colors[0], g.colors[1]]}
      start={g.start}
      end={g.end}
      style={shell}
      {...rest}
    >
      {children}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  overflow: {
    overflow: 'hidden',
  },
});
