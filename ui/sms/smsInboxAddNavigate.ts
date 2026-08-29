/**
 * Inbox Add → New transaction. One New at a time.
 *
 * FormFooter already locks Save on that screen. Double-tapping Add still
 * `router.push`es a second New; Save on the top one `back()`s onto the other.
 * Hold `createExclusiveActionLock` until the Add screen unmounts — do not
 * invent a second FormFooter mutex.
 */

import { createExclusiveActionLock } from '@/ui/components/exclusiveActionLock';
import {
  buildSmsAddHref,
  type SmsAddHrefOptions,
} from '@/ui/sms/smsNotificationTap';

const addNavigateLock = createExclusiveActionLock();

export function navigateSmsInboxAdd(
  fingerprint: string,
  options: SmsAddHrefOptions | undefined,
  push: (href: string) => void,
): boolean {
  if (!addNavigateLock.tryAcquire()) return false;
  push(buildSmsAddHref(fingerprint, options));
  return true;
}

/** Re-hold after a Strict Mode remount of the SMS Add screen. */
export function holdSmsInboxAddNavigate(): void {
  addNavigateLock.tryAcquire();
}

/** Call from SMS Add unmount so Add can open again after Back / Save. */
export function releaseSmsInboxAddNavigate(): void {
  addNavigateLock.release();
}

/** Test / dev only — drops a held lock between cases. */
export function __resetSmsInboxAddNavigateForTests(): void {
  addNavigateLock.release();
}
