/**
 * Master off-switch: with SMS_PAYEE_ALIASES_ENABLED=false the feature must
 * be invisible — same config reference back, hook a strict no-op — while
 * storage-level uniqueness stays (leftover rows cannot collide).
 */

import React from 'react';
import renderer, { act } from 'react-test-renderer';

import type { Payee } from '@/storage/local/payees';
import type { SimpleMasterManageConfig } from '@/ui/masters/SimpleMasterManageScreen';

jest.mock('../config', () => ({
  SMS_PAYEE_ALIASES_ENABLED: false,
  SMS_PAYEE_ALIAS_MIN_LENGTH: 3,
  SMS_PAYEE_ALIAS_MAX_LENGTH: 80,
}));

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { enhancePayeesManageConfig } = require('../ui/enhancePayeesManageConfig') as typeof import('../ui/enhancePayeesManageConfig');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { useSmsPayeeMatch } = require('../ui/useSmsPayeeMatch') as typeof import('../ui/useSmsPayeeMatch');

const AMAZON: Payee = {
  id: 'p-amz',
  userId: 'u1',
  name: 'Amazon',
  accountId: null,
  icon: null,
  sortOrder: 0,
};

function Probe({
  onPayeeChange,
  apiRef,
}: {
  onPayeeChange: (payeeId: string | null) => void;
  apiRef: {
    current: ReturnType<typeof useSmsPayeeMatch> | null;
  };
}) {
  const api = useSmsPayeeMatch({
    enabled: true,
    smsBody: 'spent Rs 10 at APL',
    scopedPayees: [AMAZON],
    aliasesByPayee: new Map([['p-amz', ['APL']]]),
    payeeId: null,
    onPayeeChange,
  });
  apiRef.current = api;
  return null;
}

describe('sms payee aliases off-switch', () => {
  it('enhance returns the identical config (no editor injected)', () => {
    const base = {} as SimpleMasterManageConfig<Payee>;
    expect(enhancePayeesManageConfig(base, async () => [])).toBe(base);
  });

  it('match hook is a strict no-op even with a matching body', () => {
    const onPayeeChange = jest.fn();
    const apiRef: {
      current: ReturnType<typeof useSmsPayeeMatch> | null;
    } = { current: null };
    act(() => {
      renderer.create(
        <Probe onPayeeChange={onPayeeChange} apiRef={apiRef} />,
      );
    });
    expect(onPayeeChange).not.toHaveBeenCalled();
    expect(apiRef.current!.visibleHits).toEqual([]);
  });
});
