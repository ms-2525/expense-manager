import type { ComponentProps } from 'react';
import { View } from 'react-native';

import { FieldLabel } from '@/ui/components/FieldLabel';
import { fieldStyles } from '@/ui/components/fieldStyles';
import { TextField } from '@/ui/components/TextField';

type Props = ComponentProps<typeof TextField> & {
  /**
   * Gate from `useOverlayFieldReady` — the field mounts (autofocused) only
   * when true. Before that a same-size shell + label holds the layout so
   * nothing jumps when the real field mounts.
   */
  ready: boolean;
};

/**
 * Single-field overlay popup input (master Name, Rename file, Add alias,
 * Reversal amount). Mount-gated autofocus: focusing on mount fires the IME
 * inside the overlay's resize lock (card lands behind the keyboard), while
 * never focusing forces a redundant tap. The `ready` gate (from
 * `useOverlayFieldReady`) lands the keyboard event after the lock.
 *
 * Search sheets, multi-field forms, and wheel pickers must NOT use this —
 * they deliberately keep the keyboard down.
 */
export function OverlayAutofocusField({ ready, ...fieldProps }: Props) {
  if (!ready) {
    const {
      label,
      hint,
      hintColor,
      hintBullet,
      required,
      onGearPress,
      gearAccessibilityLabel,
      dense,
      containerStyle,
    } = fieldProps;
    return (
      <View
        style={[fieldStyles.wrap, dense && fieldStyles.wrapDense, containerStyle]}
      >
        <FieldLabel
          label={label}
          hint={hint}
          hintColor={hintColor}
          hintBullet={hintBullet}
          required={required}
          onGearPress={onGearPress}
          gearAccessibilityLabel={gearAccessibilityLabel}
        />
        <View style={fieldStyles.shell} />
      </View>
    );
  }
  return <TextField autoFocus {...fieldProps} />;
}
