/**
 * Cashback % suggest policy: auto-fill, None lock, Edit seed, hide/show.
 */

import React from 'react';
import renderer, { act } from 'react-test-renderer';

import type { CashbackSuggestSpend } from '@/domain/transactions';

import { useCashbackPercentSuggest } from '../useCashbackPercentSuggest';

type ProbeApi = ReturnType<typeof useCashbackPercentSuggest>;

function spend(
  over: Partial<CashbackSuggestSpend> = {},
): CashbackSuggestSpend {
  return {
    accountId: 'hdfc',
    categoryId: 'dining',
    subcategoryId: null,
    payeeId: null,
    percentBp: 500,
    ...over,
  };
}

function times(n: number, over: Partial<CashbackSuggestSpend> = {}) {
  return Array.from({ length: n }, () => spend(over));
}

function Probe({
  args,
  apiRef,
}: {
  args: Parameters<typeof useCashbackPercentSuggest>[0];
  apiRef: { current: ProbeApi | null };
}) {
  const api = useCashbackPercentSuggest(args);
  apiRef.current = api;
  return null;
}

function renderProbe(
  args: Parameters<typeof useCashbackPercentSuggest>[0],
): {
  apiRef: { current: ProbeApi | null };
  update: (next: Parameters<typeof useCashbackPercentSuggest>[0]) => void;
} {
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

function baseArgs(
  over: Partial<Parameters<typeof useCashbackPercentSuggest>[0]> = {},
): Parameters<typeof useCashbackPercentSuggest>[0] {
  return {
    spends: times(10, { percentBp: 500 }),
    accountId: 'hdfc',
    categoryId: 'dining',
    subcategoryId: null,
    payeeId: null,
    cashbackPercent: '',
    onCashbackChange: () => undefined,
    isTransfer: false,
    ...over,
  };
}

describe('useCashbackPercentSuggest', () => {
  it('auto-fills when 100% of matching spends used one rate', () => {
    const onCashbackChange = jest.fn();
    const args = baseArgs({ onCashbackChange });
    const { apiRef, update } = renderProbe(args);
    expect(onCashbackChange).toHaveBeenCalledWith('5');
    update({ ...args, cashbackPercent: '5', onCashbackChange });
    expect(apiRef.current!.visiblePills).toEqual([]);
  });

  it('does not auto-fill when 90% + blank; shows the 5% chip', () => {
    const onCashbackChange = jest.fn();
    const { apiRef } = renderProbe(
      baseArgs({
        spends: [...times(9, { percentBp: 500 }), spend({ percentBp: null })],
        onCashbackChange,
      }),
    );
    expect(onCashbackChange).not.toHaveBeenCalled();
    expect(apiRef.current!.visiblePills).toEqual([
      { percentBp: 500, usageSharePct: 90 },
    ]);
  });

  it('hides pills when the field is filled', () => {
    const { apiRef } = renderProbe(
      baseArgs({
        spends: [...times(7, { percentBp: 100 }), ...times(3, { percentBp: 500 })],
        cashbackPercent: '1',
      }),
    );
    expect(apiRef.current!.visiblePills).toEqual([]);
  });

  it('shows pills when Cashback % is None', () => {
    const { apiRef } = renderProbe(
      baseArgs({
        spends: [...times(7, { percentBp: 100 }), ...times(3, { percentBp: 500 })],
        cashbackPercent: '',
      }),
    );
    expect(apiRef.current!.visiblePills.map((p) => p.percentBp)).toEqual([
      100, 500,
    ]);
  });

  it('None after auto-fill does not instantly re-fill the same match', () => {
    const onCashbackChange = jest.fn();
    const args = baseArgs({ onCashbackChange });
    const { apiRef, update } = renderProbe(args);
    expect(onCashbackChange).toHaveBeenCalledWith('5');
    onCashbackChange.mockClear();
    act(() => {
      apiRef.current!.onUserCashbackChange('');
    });
    update({ ...args, cashbackPercent: '', onCashbackChange });
    expect(onCashbackChange).toHaveBeenCalledTimes(1);
    expect(onCashbackChange).toHaveBeenCalledWith('');
    expect(apiRef.current!.visiblePills).toEqual([
      { percentBp: 500, usageSharePct: 100 },
    ]);
  });

  it('changing match key unlocks auto-fill for a 100% combo', () => {
    const onCashbackChange = jest.fn();
    const mixed = [...times(7, { percentBp: 100 }), ...times(3, { percentBp: 500 })];
    const args = baseArgs({ spends: mixed, onCashbackChange });
    const { update } = renderProbe(args);
    expect(onCashbackChange).not.toHaveBeenCalled();
    update({
      ...args,
      payeeId: 'swiggy',
      spends: times(4, { payeeId: 'swiggy', percentBp: 100 }),
      onCashbackChange,
    });
    expect(onCashbackChange).toHaveBeenCalledWith('1');
  });

  it('does not overwrite an Edit/copy seed that already has a %', () => {
    const onCashbackChange = jest.fn();
    renderProbe(baseArgs({ cashbackPercent: '2', onCashbackChange }));
    expect(onCashbackChange).not.toHaveBeenCalled();
  });

  it('pill pick fills that %', () => {
    const onCashbackChange = jest.fn();
    const { apiRef } = renderProbe(
      baseArgs({
        spends: [...times(7, { percentBp: 100 }), ...times(3, { percentBp: 500 })],
        onCashbackChange,
      }),
    );
    act(() => {
      apiRef.current!.onPickPill(100);
    });
    expect(onCashbackChange).toHaveBeenCalledWith('1');
  });

  it('transfer: no pills and no auto-fill', () => {
    const onCashbackChange = jest.fn();
    const { apiRef } = renderProbe(
      baseArgs({ isTransfer: true, onCashbackChange }),
    );
    expect(onCashbackChange).not.toHaveBeenCalled();
    expect(apiRef.current!.visiblePills).toEqual([]);
  });

  it('empty payee uses the no-payee bucket, not named-payee history', () => {
    const onCashbackChange = jest.fn();
    renderProbe(
      baseArgs({
        payeeId: null,
        spends: [
          ...times(4, { payeeId: null, percentBp: 100 }),
          ...times(6, { payeeId: 'swiggy', percentBp: 500 }),
        ],
        onCashbackChange,
      }),
    );
    expect(onCashbackChange).toHaveBeenCalledWith('1');
    expect(onCashbackChange).not.toHaveBeenCalledWith('5');
  });

  it('no category: no pills, no auto-fill', () => {
    const onCashbackChange = jest.fn();
    const { apiRef } = renderProbe(
      baseArgs({ categoryId: null, onCashbackChange }),
    );
    expect(onCashbackChange).not.toHaveBeenCalled();
    expect(apiRef.current!.visiblePills).toEqual([]);
  });
});
