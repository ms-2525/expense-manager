import { useCallback } from 'react';

import { useSms } from '@/ui/sms/SmsProvider';

/**
 * Silent Soft refresh (90×100) after SMS Helper keyword add/remove persist.
 * No confirm dialog — distinct from manual Soft via {@link useSmsRescan}.
 */
export function useSmsKeywordAutoRefresh() {
  const { refreshCatchUp } = useSms();
  return useCallback(async () => {
    await refreshCatchUp();
  }, [refreshCatchUp]);
}
