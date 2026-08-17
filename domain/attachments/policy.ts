export type PlanTier = 'free' | 'subscribed';

export type FilePresence = 'present' | 'missing';

/** Paid gate for add/remove only — view/share/open stay free. */
export function canMutateAttachments(planTier: PlanTier): boolean {
  return planTier === 'subscribed';
}

export function filePresence(bytesExist: boolean): FilePresence {
  return bytesExist ? 'present' : 'missing';
}

/**
 * Record exists but file bytes are gone (books-only restore).
 * Omit / true = present. New picks omit the flag.
 */
export function attachmentIsMissing(bytesPresent?: boolean): boolean {
  return bytesPresent === false;
}
