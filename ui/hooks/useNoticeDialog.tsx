/**
 * Shared notice state + WarningDialog (mode="notice") for validation / save
 * failures. Keeps masters screens off system Alert.alert.
 */

import { useCallback, useMemo, useState, type ReactElement } from 'react';

import { WarningDialog } from '@/ui/components/WarningDialog';

export type NoticeContent = {
  title: string;
  message: string;
};

export function useNoticeDialog(): {
  showNotice: (title: string, message: string) => void;
  showError: (title: string, error: unknown, fallback?: string) => void;
  dismissNotice: () => void;
  noticeDialog: ReactElement;
} {
  const [notice, setNotice] = useState<NoticeContent | null>(null);

  const showNotice = useCallback((title: string, message: string) => {
    setNotice({ title, message });
  }, []);

  const showError = useCallback(
    (title: string, error: unknown, fallback = 'Please try again.') => {
      setNotice({
        title,
        message: error instanceof Error ? error.message : fallback,
      });
    },
    [],
  );

  const dismissNotice = useCallback(() => {
    setNotice(null);
  }, []);

  const noticeDialog = useMemo(
    () => (
      <WarningDialog
        visible={notice != null}
        mode="notice"
        tone="danger"
        title={notice?.title ?? ''}
        message={notice?.message ?? ''}
        onCancel={dismissNotice}
      />
    ),
    [notice, dismissNotice],
  );

  return { showNotice, showError, dismissNotice, noticeDialog };
}
