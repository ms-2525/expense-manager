/**
 * Copy for the SMS Helper reset-to-defaults confirm (WarningDialog).
 * Pure copy — the dialog renders chips; this file owns words only.
 */

export type SmsKeywordResetCopy = {
  title: string;
  message: string;
  confirmLabel: string;
  confirmDestructive: boolean;
};

function pluralizeKeyword(count: number): string {
  return count === 1 ? 'keyword' : 'keywords';
}

/** Global group reset — restores app defaults (some removed, some added back). */
export function smsKeywordResetCopyForRestore(
  sectionTitle: string,
  removeCount: number,
  addCount: number,
): SmsKeywordResetCopy {
  const parts: string[] = [];
  if (removeCount > 0) {
    parts.push(
      `${removeCount} ${pluralizeKeyword(removeCount)} will be removed`,
    );
  }
  if (addCount > 0) {
    parts.push(
      `${addCount} ${pluralizeKeyword(addCount)} will be added back`,
    );
  }
  const impact = parts.length > 0 ? `${parts.join(' and ')}.` : '';
  return {
    title: `Reset ${sectionTitle} to defaults?`,
    message: impact
      ? `This replaces your current list with the app defaults. ${impact}`
      : 'This replaces your current list with the app defaults.',
    confirmLabel: 'Reset to defaults',
    confirmDestructive: true,
  };
}

/** Single pill tap — confirm before the keyword goes away (avoids stray taps). */
export function smsKeywordRemoveCopyForSingle(
  keyword: string,
  scopeLabel: string,
): SmsKeywordResetCopy {
  return {
    title: `Remove “${keyword}”?`,
    message: `This keyword will be removed from ${scopeLabel}. You can add it back later with +.`,
    confirmLabel: 'Remove',
    confirmDestructive: true,
  };
}

/** Per-account reset — clears to empty (no defaults to add back). */
export function smsKeywordResetCopyForClear(
  accountName: string,
  removeCount: number,
): SmsKeywordResetCopy {
  return {
    title: `Reset keywords for ${accountName}?`,
    message:
      removeCount > 0
        ? `${removeCount} ${pluralizeKeyword(removeCount)} will be removed. No defaults will be added back — this account will then match no account chips (unmapped messages only).`
        : 'No keywords to remove.',
    confirmLabel: 'Clear keywords',
    confirmDestructive: true,
  };
}
