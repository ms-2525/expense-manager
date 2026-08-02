/**
 * Sets the native stack header to the current screen title (last path hop).
 * Pass `null` / empty to leave the screen’s static layout title alone.
 */

import { useNavigation } from 'expo-router';
import { useLayoutEffect, useMemo } from 'react';

import {
  formatStackPathTitle,
  StackPathTitle,
  type StackPathSegment,
} from '@/ui/navigation/StackPathTitle';

function segmentsKey(segments: StackPathSegment[] | null | undefined): string {
  if (!segments?.length) return '';
  return segments.map((s) => `${s.emoji ?? ''}\u0001${s.label}`).join('\u0000');
}

export function useStackPathTitle(
  segments: StackPathSegment[] | null | undefined,
): void {
  const navigation = useNavigation();
  // Stable identity so callers can pass a new array with the same hops.
  const key = useMemo(() => segmentsKey(segments), [segments]);

  useLayoutEffect(() => {
    if (!segments?.length) return;

    const snapshot = segments.map((s) => ({
      label: s.label,
      emoji: s.emoji ?? null,
    }));

    navigation.setOptions({
      title: formatStackPathTitle(snapshot),
      headerTitle: () => <StackPathTitle segments={snapshot} />,
    });
  }, [navigation, key, segments]);
}
