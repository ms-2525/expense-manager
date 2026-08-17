/**
 * Footer Cancel on a dirty create/edit form.
 * Same prompt as Back (`requestLeave`). Do not `allowLeaveOnce` first.
 */
export function formFooterCancelLeave(args: {
  requestLeave: (leave: () => void) => void;
  onCancel?: () => void;
  goBack: () => void;
}): void {
  args.requestLeave(() => {
    if (args.onCancel) args.onCancel();
    else args.goBack();
  });
}
