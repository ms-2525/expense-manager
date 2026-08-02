export function formatSmsSyncError(error: unknown): string {
  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }
  return 'Could not read or parse SMS from this device.';
}

export function logSmsSyncError(scope: string, error: unknown): void {
  if (__DEV__) {
    console.warn(`[SmsProvider] ${scope}`, error);
  }
}
