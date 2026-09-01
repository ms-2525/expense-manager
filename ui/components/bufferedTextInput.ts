/**
 * Android IME ghost / doubled keys: a controlled TextInput `value` that lags
 * one keystroke (heavy parent re-render) overwrites native text, so the first
 * letters repeat or Space is applied twice.
 *
 * Keep the native field uncontrolled while typing. Only write text when the
 * parent value is an external change (Clear, suggestion pick, form seed).
 * Parent must echo the exact string this field emitted — do not trim here.
 */

import { useCallback, useLayoutEffect, useRef, type RefObject } from 'react';
import type { TextInput } from 'react-native';

export function nativeTextWrite({
  parentValue,
  lastEmitted,
  pendingFromUser,
}: {
  parentValue: string;
  lastEmitted: string;
  pendingFromUser: boolean;
}): { apply: string | null; catchUp: boolean } {
  if (parentValue === lastEmitted) {
    return { apply: null, catchUp: true };
  }
  if (pendingFromUser) {
    return { apply: null, catchUp: false };
  }
  return { apply: parentValue, catchUp: false };
}

function writeNativeText(input: TextInput | null, text: string): void {
  input?.setNativeProps?.({ text });
}

export function useBufferedTextInput(
  value: string,
  onChangeText: (text: string) => void,
  forwardedRef?: RefObject<TextInput | null>,
): {
  inputRef: RefObject<TextInput | null>;
  defaultValue: string;
  onChangeText: (text: string) => void;
  applyExternalText: (text: string) => void;
} {
  const ownedRef = useRef<TextInput | null>(null);
  const inputRef = forwardedRef ?? ownedRef;
  const lastEmittedRef = useRef(value);
  const pendingFromUserRef = useRef(false);
  const onChangeRef = useRef(onChangeText);
  onChangeRef.current = onChangeText;

  const seedRef = useRef(value);

  useLayoutEffect(() => {
    const decision = nativeTextWrite({
      parentValue: value,
      lastEmitted: lastEmittedRef.current,
      pendingFromUser: pendingFromUserRef.current,
    });
    if (decision.catchUp) {
      pendingFromUserRef.current = false;
    }
    if (decision.apply != null) {
      lastEmittedRef.current = decision.apply;
      writeNativeText(inputRef.current, decision.apply);
    }
  }, [inputRef, value]);

  const handleChange = useCallback((text: string) => {
    lastEmittedRef.current = text;
    pendingFromUserRef.current = true;
    onChangeRef.current(text);
  }, []);

  const applyExternalText = useCallback((text: string) => {
    lastEmittedRef.current = text;
    pendingFromUserRef.current = false;
    writeNativeText(inputRef.current, text);
    onChangeRef.current(text);
  }, [inputRef]);

  return {
    inputRef,
    defaultValue: seedRef.current,
    onChangeText: handleChange,
    applyExternalText,
  };
}
