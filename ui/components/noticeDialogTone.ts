/**
 * Single-OK notice card tone.
 * Friendly / validation (“name required”, “backup ready”) → amber.
 * Save / load failures → red.
 */
export type NoticeDialogKind = 'notice' | 'error';

export function noticeDialogTone(
  kind: NoticeDialogKind,
): 'warning' | 'danger' {
  return kind === 'error' ? 'danger' : 'warning';
}
