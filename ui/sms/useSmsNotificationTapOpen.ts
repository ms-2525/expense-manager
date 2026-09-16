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
  subscribeSmsNotificationTapRemembered,
  takeSmsNotificationTap,
} from '@/ui/sms/smsNotificationTap';

export function useSmsNotificationTapOpen(input: {
  userId: string | null | undefined;
  featureAvailable: boolean;
  inboxReady: boolean;
  inboxRefreshing: boolean;
  isCandidateInInbox: (fingerprint: string) => boolean;
  openAdd: (fingerprint: string) => void;
}): void {
  const {
    userId,
    featureAvailable,
    inboxReady,
    inboxRefreshing,
    isCandidateInInbox,
    openAdd,
  } = input;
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
    return subscribeSmsNotificationTapRemembered(() => {
      setTapEpoch((epoch) => epoch + 1);
    });
  }, []);

  useEffect(() => {
    if (!userId || !featureAvailable) return;
    void consumeColdStartSmsNotificationTap(queueTap);
  }, [userId, featureAvailable, queueTap]);

  useEffect(() => {
    const fingerprint = peekSmsNotificationTap();
    const candidateFound = fingerprint
      ? isCandidateInInbox(fingerprint)
      : false;
    if (
      !canOpenSmsAddAfterNotificationTap({
        fingerprint,
        userId,
        featureAvailable,
        inboxReady,
        candidateFound,
        inboxRefreshing,
      })
    ) {
      return;
    }
    const taken = takeSmsNotificationTap();
    if (!fingerprint || !taken) return;
    openAdd(taken);
    clearSmsNotificationTapResponse();
  }, [
    userId,
    featureAvailable,
    inboxReady,
    inboxRefreshing,
    isCandidateInInbox,
    openAdd,
    tapEpoch,
  ]);
}
