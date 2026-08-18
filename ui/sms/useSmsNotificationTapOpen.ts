/**
 * SMS tray tap → Add transaction after the UI is hot.
 *
 * Listener + cold-start consume only queue the SMS id. Opening Add from those
 * callbacks is cancelled when SmsProvider remounts and leaves the user on Home.
 */

import { useCallback, useEffect, useState } from 'react';

import {
  addSmsNotificationResponseListener,
  clearSmsNotificationTapResponse,
  consumeColdStartSmsNotificationTap,
} from '@/ui/sms/notifications';
import {
  canOpenSmsAddAfterNotificationTap,
  peekSmsNotificationTap,
  rememberSmsNotificationTap,
  takeSmsNotificationTap,
} from '@/ui/sms/smsNotificationTap';

export function useSmsNotificationTapOpen(input: {
  userId: string | null | undefined;
  featureAvailable: boolean;
  inboxReady: boolean;
  openAdd: (fingerprint: string) => void;
}): void {
  const { userId, featureAvailable, inboxReady, openAdd } = input;
  const [tapEpoch, setTapEpoch] = useState(0);

  const queueTap = useCallback((fingerprint: string) => {
    rememberSmsNotificationTap(fingerprint);
    setTapEpoch((epoch) => epoch + 1);
  }, []);

  useEffect(() => {
    const sub = addSmsNotificationResponseListener(queueTap);
    return () => sub.remove();
  }, [queueTap]);

  useEffect(() => {
    if (!userId || !featureAvailable) return;
    void consumeColdStartSmsNotificationTap(queueTap);
  }, [userId, featureAvailable, queueTap]);

  useEffect(() => {
    if (
      !canOpenSmsAddAfterNotificationTap({
        fingerprint: peekSmsNotificationTap(),
        userId,
        featureAvailable,
        inboxReady,
      })
    ) {
      return;
    }
    const fingerprint = takeSmsNotificationTap();
    if (!fingerprint) return;
    openAdd(fingerprint);
    clearSmsNotificationTapResponse();
  }, [userId, featureAvailable, inboxReady, openAdd, tapEpoch]);
}
