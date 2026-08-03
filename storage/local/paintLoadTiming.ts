/**
 * Optional dev-only timing for paint revalidate loads.
 * Off by default — enable from a debugger or a one-line call when profiling.
 */

let timingEnabled = false;

export function setPaintLoadTimingEnabled(enabled: boolean): void {
  timingEnabled = enabled;
}

export function isPaintLoadTimingEnabled(): boolean {
  return timingEnabled;
}

/**
 * Run `fn` and, when timing is enabled in __DEV__, log elapsed ms.
 * Production / disabled: zero overhead beyond one boolean check.
 */
export async function withPaintLoadTiming<T>(
  label: string,
  fn: () => Promise<T>,
): Promise<T> {
  // Jest sets NODE_ENV=test; never spam test output even if someone enables timing.
  if (
    !timingEnabled ||
    process.env.NODE_ENV === 'test' ||
    typeof __DEV__ === 'undefined' ||
    !__DEV__
  ) {
    return fn();
  }
  const started = Date.now();
  try {
    return await fn();
  } finally {
    // eslint-disable-next-line no-console
    console.log(`[paint-load] ${label}: ${Date.now() - started}ms`);
  }
}
