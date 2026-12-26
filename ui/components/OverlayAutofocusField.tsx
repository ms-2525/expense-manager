import { useEffect, useRef, type ComponentProps } from 'react';
import type { TextInput } from 'react-native';

import { focusHostTextInput } from '@/ui/components/focusHostTextInput';
import { useOverlayContentReady } from '@/ui/components/overlayContentReady';
import { TextField } from '@/ui/components/TextField';

type Props = Omit<ComponentProps<typeof TextField>, 'autoFocus' | 'inputRef'>;

/**
 * Single-field overlay popup input (master Name, Rename file, Add alias,
 * Reversal amount). The field stays mounted from the first frame so a tap
 * works immediately and the exit animation keeps showing its text. Once the
 * enclosing `CenteredOverlay` has finished its enter motion, focus runs
 * through `focusHostTextInput` (Android drops a single focus after Modals).
 *
 * Search sheets, multi-field forms, and wheel pickers must NOT use this —
 * they deliberately keep the keyboard down.
 */
export function OverlayAutofocusField(fieldProps: Props) {
  const ready = useOverlayContentReady();
  const inputRef = useRef<TextInput | null>(null);
  const editable = fieldProps.editable !== false;

  useEffect(() => {
    if (!ready || !editable) return;
    const input = inputRef.current;
    if (!input) return;
    if (typeof input.isFocused === 'function' && input.isFocused()) return;
    return focusHostTextInput(input);
  }, [ready, editable]);

  return <TextField {...fieldProps} inputRef={inputRef} />;
}
