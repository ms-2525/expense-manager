/**
 * Fullscreen chrome visibility (PRD-attachments Share / Delete / Open / missing).
 */

import type { FilePresence } from './policy';
import type { PlanTier } from './policy';
import { canMutateAttachments } from './policy';

export type AttachmentViewerContext = 'form' | 'detail' | 'index';

export type FullscreenChrome = {
  showShare: boolean;
  showDelete: boolean;
  showOpen: boolean;
  /** Label-only rename (extension stays). Any present-file preview. */
  showRename: boolean;
  /** Text-only restore hint; no deep-link button. */
  showMissingHint: boolean;
};

export function fullscreenChrome(input: {
  presence: FilePresence;
  context: AttachmentViewerContext;
  planTier: PlanTier;
}): FullscreenChrome {
  if (input.presence === 'missing') {
    return {
      showShare: false,
      showDelete: false,
      showOpen: false,
      showRename: false,
      showMissingHint: true,
    };
  }

  const showDelete =
    input.context === 'form' && canMutateAttachments(input.planTier);

  return {
    showShare: true,
    showDelete,
    showOpen: true,
    showRename: true,
    showMissingHint: false,
  };
}

/** Tip copy for missing-file fullscreen (no navigation button). */
export const MISSING_FILE_HINT =
  'If you have an attachments backup, restore it from Settings → Backup & Restore → Attachments.';

/** Compact list / strip label when the record is linked but bytes are gone. */
export const MISSING_FILE_LIST_LABEL = 'File not on this phone';
