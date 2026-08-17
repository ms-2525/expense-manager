/**
 * All-attachments “linked to” tap → transaction detail or account notes doorway.
 */

import type { Href } from 'expo-router';

import type { AttachmentParentKind } from '@/domain/attachments';

export function attachmentParentHref(
  kind: AttachmentParentKind,
  parentId: string,
): Href {
  const id = parentId.trim();
  if (kind === 'transaction') {
    return `/transactions/${id}` as Href;
  }
  return `/accounts/${id}/notes` as Href;
}
