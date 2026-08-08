/**
 * Live master emoji quick-pick list (MRU from AsyncStorage + defaults).
 */

import { useEffect, useSyncExternalStore } from 'react';

import {
  getMasterEmojiPickerSnapshot,
  loadMasterEmojiPicker,
  subscribeMasterEmojiPicker,
} from '@/storage/prefs/masterEmojiPicker';

/** Returns the 28-slot picker list; re-renders when a commit bumps MRU. */
export function useMasterEmojiPicker(): string[] {
  const picks = useSyncExternalStore(
    subscribeMasterEmojiPicker,
    getMasterEmojiPickerSnapshot,
    getMasterEmojiPickerSnapshot,
  );

  useEffect(() => {
    void loadMasterEmojiPicker();
  }, []);

  return picks;
}
