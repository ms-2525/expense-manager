/**
 * DRY route for simple Settings masters (tags / payees / payment modes / cashback).
 * Scope gate → account picker (Account-wise) → SimpleMasterManageScreen.
 */

import { useMemo } from 'react';

import type { MasterType } from '@/domain/masters';
import { MasterScopeGateShell } from '@/ui/masters/MasterScopeGateShell';
import {
  SimpleMasterManageScreen,
  type SimpleMasterManageConfig,
} from '@/ui/masters/SimpleMasterManageScreen';
import { useMasterScopeGate } from '@/ui/masters/useMasterScopeGate';
import { useOptionalAccountIdParam } from '@/ui/masters/useOptionalAccountIdParam';

export type SimpleMasterSettingsRouteProps<T> = {
  masterType: MasterType;
  /** Stack title root, e.g. "Payment modes". */
  pathRoot: string;
  /** Path without query, e.g. `/settings/payment-modes`. */
  listPath: string;
  /** Picker copy: "payment modes". */
  entityLabel: string;
  countSingular: string;
  countPlural: string;
  createConfig: (accountId?: string | null) => SimpleMasterManageConfig<T>;
};

export function SimpleMasterSettingsRoute<T>({
  masterType,
  pathRoot,
  listPath,
  entityLabel,
  countSingular,
  countPlural,
  createConfig,
}: SimpleMasterSettingsRouteProps<T>) {
  const accountId = useOptionalAccountIdParam();
  const { loading, needsAccountPicker, error, hasPainted, reload } =
    useMasterScopeGate(masterType, accountId);

  const config = useMemo(
    () => createConfig(accountId ?? null),
    [accountId, createConfig],
  );

  return (
    <MasterScopeGateShell
      loading={loading}
      error={error}
      hasPainted={hasPainted}
      needsAccountPicker={needsAccountPicker}
      onRetry={reload}
      picker={{
        entityLabel,
        listPath,
        masterType,
        countSingular,
        countPlural,
      }}
    >
      <SimpleMasterManageScreen
        config={config}
        accountId={accountId ?? null}
        pathRoot={pathRoot}
      />
    </MasterScopeGateShell>
  );
}
