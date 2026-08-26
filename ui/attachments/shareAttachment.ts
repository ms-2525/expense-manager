import * as Sharing from 'expo-sharing';

import {
  copyAttachmentForSystemShare,
  type AttachmentShareHandoff,
} from '@/ui/attachments/shareHandoff';

export async function shareAttachmentFile(
  item: AttachmentShareHandoff,
): Promise<void> {
  const available = await Sharing.isAvailableAsync();
  if (!available) {
    throw new Error('Sharing is not available on this device.');
  }
  const uri = await copyAttachmentForSystemShare(item);
  await Sharing.shareAsync(uri, {
    mimeType: item.contentType ?? undefined,
    UTI: item.contentType ?? undefined,
    dialogTitle: item.originalFilename,
  });
}
