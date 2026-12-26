/**
 * Shared notice state + WarningDialog (mode="notice").
 * showNotice = amber (name required, backup ready). showError = red.
 * Keeps masters screens off system Alert.alert.
 */

import { useCallback, useMemo, useState, type ReactElement } from 'react';

import { noticeDialogTone } from '@/ui/components/noticeDialogTone';
import { WarningDialog } from '@/ui/components/WarningDialog';

export type NoticeContent = {
  title: string;
  message: string;
  kind: 'notice' | 'error';
};

export function useNoticeDialog(): {
  showNotice: (title: string, message: string) => void;
  showError: (title: string, error: unknown, fallback?: string) => void;
  dismissNotice: () => void;
  noticeDialog: ReactElement;
} {
  const [notice, setNotice] = useState<NoticeContent | null>(null);

  const showNotice = useCallback((title: string, message: string) => {
    setNotice({ title, message, kind: 'notice' });
  }, []);

  const showError = useCallback(
    (title: string, error: unknown, fallback = 'Please try again.') => {
      const detail = error instanceof Error ? error.message : '';
      setNotice({
        title,
        message: detail.trim().length > 0 ? detail : fallback,
        kind: 'error',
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
        tone={noticeDialogTone(notice?.kind ?? 'notice')}
        title={notice?.title ?? ''}
        message={notice?.message ?? ''}
        onCancel={dismissNotice}
      />
    ),
    [notice, dismissNotice],
  );

  return { showNotice, showError, dismissNotice, noticeDialog };
}
