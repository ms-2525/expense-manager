import { useEffect } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { rememberSmsNotificationTap } from '@/ui/sms/smsNotificationTap';

/**
 * Doorway for native Bank SMS tray taps (`expensemanager://sms-live-tap?fp=`).
 * Queues the SMS id then leaves — Add opens from useSmsNotificationTapOpen
 * once the inbox is ready. Do not render a screen here.
 */
export default function SmsLiveTapDoorway() {
  const { fp } = useLocalSearchParams<{ fp?: string | string[] }>();
  const router = useRouter();

  useEffect(() => {
    const raw = Array.isArray(fp) ? fp[0] : fp;
    if (typeof raw === 'string' && raw.trim().length > 0) {
      rememberSmsNotificationTap(raw);
    }
    router.replace('/');
  }, [fp, router]);

  return null;
}
