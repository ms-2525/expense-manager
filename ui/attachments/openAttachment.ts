/**
 * Open attachment with the system default app.
 * Android: expo-intent-launcher VIEW intent (requires native rebuild after install).
 * iOS: share sheet hand-off (no IntentLauncher on iOS).
 */

import * as FileSystem from 'expo-file-system/legacy';
import * as IntentLauncher from 'expo-intent-launcher';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

/** Open with the system default app (PDF / docs / other). */
export async function openAttachmentWithSystemApp(
  localUri: string,
  contentType: string | null,
): Promise<void> {
  if (Platform.OS === 'android') {
    const contentUri = await FileSystem.getContentUriAsync(localUri);
    await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
      data: contentUri,
      flags: 1,
      type: contentType ?? '*/*',
    });
    return;
  }

  const available = await Sharing.isAvailableAsync();
  if (!available) {
    throw new Error('Cannot open this file on this device.');
  }
  await Sharing.shareAsync(localUri, {
    mimeType: contentType ?? undefined,
    UTI: contentType ?? undefined,
  });
}
