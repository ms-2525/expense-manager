/**
 * Pure leave decisions for unsaved-changes guard (unit-tested without RN nav).
 */

export type AmbiguousLeaveDecision =
  | 'allow'
  | 'show_dialog'
  | 'keep_editing';

export function decideAmbiguousLeave(args: {
  enabled: boolean;
  isDirty: boolean;
  /** One-shot bypass after Save / confirmed Discard / delete-success. */
  allowOnce: boolean;
  dialogVisible: boolean;
}): AmbiguousLeaveDecision {
  if (!args.enabled || args.allowOnce || !args.isDirty) {
    return 'allow';
  }
  if (args.dialogVisible) {
    return 'keep_editing';
  }
  return 'show_dialog';
}
