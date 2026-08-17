/**
 * Promise + WarningDialog for a count (zip rematch / overwrite).
 * Import and overwrite wrappers share this — do not copy a third.
 */

import { useCallback, useRef, useState, type ReactNode } from 'react';

import { WarningDialog } from '@/ui/components/WarningDialog';

export type CountWarningConfirmSpec = {
  title: string;
  message: (count: number) => string;
  confirmLabel: string;
  confirmDestructive?: boolean;
};

export function useCountWarningConfirm(spec: CountWarningConfirmSpec): {
  confirm: (count: number) => Promise<boolean>;
  dialog: ReactNode;
} {
  const [open, setOpen] = useState(false);
  const [count, setCount] = useState(0);
  const resolveRef = useRef<((ok: boolean) => void) | null>(null);

  const confirm = useCallback((nextCount: number) => {
    setCount(nextCount);
    setOpen(true);
    return new Promise<boolean>((resolve) => {
      resolveRef.current = resolve;
    });
  }, []);

  const finish = useCallback((ok: boolean) => {
    setOpen(false);
    resolveRef.current?.(ok);
    resolveRef.current = null;
  }, []);

  const dialog = (
    <WarningDialog
      visible={open}
      tone="warning"
      title={spec.title}
      message={spec.message(count)}
      cancelLabel="Not now"
      confirmLabel={spec.confirmLabel}
      confirmDestructive={spec.confirmDestructive}
      onCancel={() => finish(false)}
      onConfirm={() => finish(true)}
    />
  );

  return { confirm, dialog };
}
