/**
 * Whether the installed native binary registered Expo LinearGradient.
 * Dev clients built before `expo-linear-gradient` was added lack this ViewManager
 * and crash on mount — callers fall back to solid fills until rebuild.
 */

import { UIManager } from 'react-native';

const CANDIDATE_NAMES = [
  'ViewManagerAdapter_ExpoLinearGradient',
  'RCTViewManagerAdapter_ExpoLinearGradient',
  'ExpoLinearGradient',
] as const;

function managerExists(name: string): boolean {
  try {
    const config = UIManager.getViewManagerConfig?.(name);
    if (config != null) return true;
  } catch {
    // Fabric may throw for unknown names.
  }
  // Legacy Paper registry (defensive).
  const legacy = (UIManager as unknown as Record<string, unknown>)[name];
  return legacy != null;
}

let cached: boolean | null = null;

export function hasNativeLinearGradient(): boolean {
  if (cached != null) return cached;
  cached = CANDIDATE_NAMES.some(managerExists);
  return cached;
}
