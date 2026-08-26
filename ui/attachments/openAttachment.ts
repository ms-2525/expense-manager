/**
 * Open attachment with the system default app.
 * Android: expo-intent-launcher VIEW intent (requires native rebuild after install).
 * iOS: share sheet hand-off (no IntentLauncher on iOS).
 * Copies to a cache file named with original_filename first — stored bytes stay UUID.
 */

import * as FileSystem from 'expo-file-system/legacy';
import * as IntentLauncher from 'expo-intent-launcher';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import {
  copyAttachmentForSystemShare,
  type AttachmentShareHandoff,
} from '@/ui/attachments/shareHandoff';

/** Open with the system default app (PDF / docs / other). */
export async function openAttachmentWithSystemApp(
  item: AttachmentShareHandoff,
): Promise<void> {
  const uri = await copyAttachmentForSystemShare(item);
  const mimeType = item.contentType ?? undefined;

  if (Platform.OS === 'android') {
    const contentUri = await FileSystem.getContentUriAsync(uri);
    await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
      data: contentUri,
      flags: 1,
      type: mimeType ?? '*/*',
    });
    return;
  }

  const available = await Sharing.isAvailableAsync();
  if (!available) {
    throw new Error('Cannot open this file on this device.');
  }
  await Sharing.shareAsync(uri, {
    mimeType,
    UTI: mimeType,
  });
}
