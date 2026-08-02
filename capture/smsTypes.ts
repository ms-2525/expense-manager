/** One SMS payload from the thin Android capture adapter (no business rules). */
export type CapturedSmsMessage = {
  body: string;
  receivedAt: string;
  originatingAddress: string | null;
  /** Android SMS row id when inbox read provides it; live listener may omit. */
  deviceSmsId?: string;
};

export type SmsCaptureSubscription = {
  remove: () => void;
};
