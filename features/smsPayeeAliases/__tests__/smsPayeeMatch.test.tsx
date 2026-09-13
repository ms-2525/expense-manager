/**
 * useSmsPayeeMatch contract: 0 hits → no touch; 1 hit → quiet auto-fill
 * (self-set only — never clears another source's payee); 2+ hits →
 * visible pills A–Z until the user picks.
 */

import React from 'react';
import renderer, { act } from 'react-test-renderer';

import type { Payee } from '@/storage/local/payees';

import {
  useSmsPayeeMatch,
} from '../ui/useSmsPayeeMatch';

function payee(id: string, name: string): Payee {
  return {
    id,
    userId: 'u1',
    name,
    accountId: null,
    icon: null,
    sortOrder: 0,
  };
}

const AMAZON = payee('p-amz', 'Amazon');
const HDFC = payee('p-hdfc', 'HDFC');

type ProbeApi = ReturnType<typeof useSmsPayeeMatch>;

function Probe({
  args,
  apiRef,
}: {
  args: Parameters<typeof useSmsPayeeMatch>[0];
  apiRef: { current: ProbeApi | null };
}) {
  const api = useSmsPayeeMatch(args);
  apiRef.current = api;
  return null;
}

function renderProbe(
  args: Parameters<typeof useSmsPayeeMatch>[0],
): { apiRef: { current: ProbeApi | null }; update: (next: Parameters<typeof useSmsPayeeMatch>[0]) => void } {
  const apiRef: { current: ProbeApi | null } = { current: null };
  let tree: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(<Probe args={args} apiRef={apiRef} />);
  });
  return {
    apiRef,
    update: (next) => {
      act(() => {
        tree!.update(<Probe args={next} apiRef={apiRef} />);
      });
    },
  };
}

const ALIASES = new Map<string, readonly string[]>([
  ['p-amz', ['APL', 'AMAZON PAY']],
]);

function baseArgs(
  over: Partial<Parameters<typeof useSmsPayeeMatch>[0]> = {},
): Parameters<typeof useSmsPayeeMatch>[0] {
  return {
    enabled: true,
    smsBody: 'spent Rs 10 at APL',
    scopedPayees: [AMAZON, HDFC],
    aliasesByPayee: ALIASES,
    payeeId: null,
    onPayeeChange: () => undefined,
    ...over,
  };
}

describe('useSmsPayeeMatch', () => {
  it('one hit → quiet auto-fill, no pills', () => {
    const onPayeeChange = jest.fn();
    const { apiRef } = renderProbe(baseArgs({ onPayeeChange }));
    expect(onPayeeChange).toHaveBeenCalledTimes(1);
    expect(onPayeeChange).toHaveBeenCalledWith('p-amz');
    expect(apiRef.current!.visibleHits).toEqual([]);
  });

  it('two hits → no auto-fill; pills A–Z', () => {
    const onPayeeChange = jest.fn();
    const { apiRef } = renderProbe(
      baseArgs({
        smsBody: 'paid Amazon via HDFC',
        onPayeeChange,
      }),
    );
    expect(onPayeeChange).not.toHaveBeenCalled();
    expect(apiRef.current!.visibleHits.map((h) => h.name)).toEqual([
      'Amazon',
      'HDFC',
    ]);
  });

  it('no hits → leaves payee alone', () => {
    const onPayeeChange = jest.fn();
    const { apiRef } = renderProbe(
      baseArgs({ smsBody: 'hello bank', onPayeeChange }),
    );
    expect(onPayeeChange).not.toHaveBeenCalled();
    expect(apiRef.current!.visibleHits).toEqual([]);
  });

  it('never clears a payee it did not set (e.g. mapping seed)', () => {
    const onPayeeChange = jest.fn();
    renderProbe(
      baseArgs({ smsBody: 'hello bank', payeeId: 'p-seed', onPayeeChange }),
    );
    expect(onPayeeChange).not.toHaveBeenCalled();
  });

  it('clears a self-set payee when later recompute finds no hit', () => {
    const onPayeeChange = jest.fn();
    const args = baseArgs({ onPayeeChange });
    const { apiRef, update } = renderProbe(args);
    expect(onPayeeChange).toHaveBeenLastCalledWith('p-amz');
    // From-account switch narrows the scoped list to nothing.
    update({ ...args, scopedPayees: [], payeeId: 'p-amz' });
    expect(onPayeeChange).toHaveBeenLastCalledWith(null);
    expect(apiRef.current!.visibleHits).toEqual([]);
  });

  it('new body with many hits takes back a stale single-fill', () => {
    const BIGB = payee('p-big', 'Bigbasket');
    const onPayeeChange = jest.fn();
    const args = baseArgs({
      smsBody: 'bought at Amazon',
      scopedPayees: [AMAZON, BIGB],
      aliasesByPayee: new Map([...ALIASES, ['p-big', ['One']]]),
      onPayeeChange,
    });
    const { apiRef, update } = renderProbe(args);
    expect(onPayeeChange).toHaveBeenLastCalledWith('p-amz');
    // Same SMS, alias "One" now resolves too ("Amazon one") — the stale
    // Amazon fill must be taken back, leaving blank + 2 pills.
    update({ ...args, smsBody: 'Amazon one', payeeId: 'p-amz' });
    expect(onPayeeChange).toHaveBeenLastCalledWith(null);
    expect(apiRef.current!.visibleHits.map((h) => h.name)).toEqual([
      'Amazon',
      'Bigbasket',
    ]);
  });
  it('holds every fill until alias data is ready (no flash)', () => {
    const onPayeeChange = jest.fn();
    const args = baseArgs({ onPayeeChange, dataReady: false });
    const { apiRef, update } = renderProbe(args);
    expect(onPayeeChange).not.toHaveBeenCalled();
    expect(apiRef.current!.visibleHits).toEqual([]);
    update({ ...args, dataReady: true });
    expect(onPayeeChange).toHaveBeenCalledWith('p-amz');
  });
  it('pill pick fills and hides pills', () => {
    const onPayeeChange = jest.fn();
    const { apiRef } = renderProbe(
      baseArgs({ smsBody: 'paid Amazon via HDFC', onPayeeChange }),
    );
    expect(apiRef.current!.visibleHits).toHaveLength(2);
    act(() => {
      apiRef.current!.onPickHit('p-hdfc');
    });
    expect(onPayeeChange).toHaveBeenCalledWith('p-hdfc');
    expect(apiRef.current!.visibleHits).toEqual([]);
  });

  it('popup pick (onUserPickedPayee) locks and hides pills', () => {
    const { apiRef } = renderProbe(
      baseArgs({ smsBody: 'paid Amazon via HDFC' }),
    );
    expect(apiRef.current!.visibleHits).toHaveLength(2);
    act(() => {
      apiRef.current!.onUserPickedPayee();
    });
    expect(apiRef.current!.visibleHits).toEqual([]);
  });

  it('disabled → no fill, no pills', () => {
    const onPayeeChange = jest.fn();
    const { apiRef } = renderProbe(
      baseArgs({ enabled: false, onPayeeChange }),
    );
    expect(onPayeeChange).not.toHaveBeenCalled();
    expect(apiRef.current!.visibleHits).toEqual([]);
  });
});
