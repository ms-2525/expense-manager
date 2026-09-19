/**
 * Guided add last step focuses Remarks. Cancel still stops the chain.
 */

import React, { useRef } from 'react';
import { Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import type { GuidedEntryFields } from '@/ui/components/transactionGuidedEntry';
import { overlayHostImeFocusDelay, overlayExitDuration } from '@/ui/motion';

import {
  useGuidedTransactionEntry,
  type UseGuidedTransactionEntryResult,
} from '../useGuidedTransactionEntry';

function Harness({
  mode,
  fields,
  hasSubs,
  bind,
}: {
  mode: 'blank' | 'sms';
  fields: GuidedEntryFields;
  hasSubs: (id: string | null) => boolean;
  bind: (api: UseGuidedTransactionEntryResult) => void;
}) {
  const fieldsRef = useRef(fields);
  fieldsRef.current = fields;
  const api = useGuidedTransactionEntry({
    mode,
    getFields: () => fieldsRef.current,
    categoryHasSubs: hasSubs,
  });
  bind(api);
  return <Text testID="remarks-focus">{String(api.remarksFocusRequestId)}</Text>;
}

function filledExpense(partial: Partial<GuidedEntryFields> = {}): GuidedEntryFields {
  return {
    type: 'expense',
    accountId: 'a1',
    transferToAccountId: null,
    amount: '10',
    categoryId: null,
    subcategoryId: null,
    ...partial,
  };
}

describe('useGuidedTransactionEntry remarks focus', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('SMS expense: after category with no subs, focuses remarks once the sheet has closed', () => {
    const fields = filledExpense();
    let api!: UseGuidedTransactionEntryResult;
    act(() => {
      renderer.create(
        <Harness
          mode="sms"
          fields={fields}
          hasSubs={() => false}
          bind={(next) => {
            api = next;
          }}
        />,
      );
    });
    act(() => {
      jest.advanceTimersByTime(overlayExitDuration);
    });
    expect(api.categoryOpenRequestId).toBe(1);
    expect(api.remarksFocusRequestId).toBe(0);

    fields.categoryId = 'c1';
    act(() => {
      api.afterCategoryPicked(false, { categoryId: 'c1' });
    });
    expect(api.remarksFocusRequestId).toBe(0);

    act(() => {
      jest.advanceTimersByTime(overlayExitDuration);
    });
    // Overlay unmount uses this same clock — focusing here still hits the Modal window.
    expect(api.remarksFocusRequestId).toBe(0);

    act(() => {
      jest.advanceTimersByTime(overlayHostImeFocusDelay - overlayExitDuration);
    });
    expect(api.remarksFocusRequestId).toBe(1);
  });

  it('SMS expense: after subcategory, focuses remarks', () => {
    const fields = filledExpense();
    let api!: UseGuidedTransactionEntryResult;
    act(() => {
      renderer.create(
        <Harness
          mode="sms"
          fields={fields}
          hasSubs={(id) => id === 'c1'}
          bind={(next) => {
            api = next;
          }}
        />,
      );
    });
    act(() => {
      jest.advanceTimersByTime(overlayExitDuration);
    });

    fields.categoryId = 'c1';
    act(() => {
      const { openSubcategory } = api.afterCategoryPicked(true, {
        categoryId: 'c1',
      });
      expect(openSubcategory).toBe(true);
      api.markAwaitingSubcategory();
      api.requestSubOpen();
    });
    expect(api.remarksFocusRequestId).toBe(0);

    fields.subcategoryId = 's1';
    act(() => {
      api.completeStep('subcategory', { subcategoryId: 's1' });
    });
    act(() => {
      jest.advanceTimersByTime(overlayExitDuration);
    });
    expect(api.remarksFocusRequestId).toBe(0);
    act(() => {
      jest.advanceTimersByTime(overlayHostImeFocusDelay - overlayExitDuration);
    });
    expect(api.remarksFocusRequestId).toBe(1);
  });

  it('SMS transfer: after amount is already filled, focuses remarks (no category)', () => {
    const fields = filledExpense({
      type: 'transfer',
      transferToAccountId: 'to',
    });
    let api!: UseGuidedTransactionEntryResult;
    act(() => {
      renderer.create(
        <Harness
          mode="sms"
          fields={fields}
          hasSubs={() => false}
          bind={(next) => {
            api = next;
          }}
        />,
      );
    });
    expect(api.remarksFocusRequestId).toBe(0);
    act(() => {
      jest.advanceTimersByTime(overlayExitDuration);
    });
    expect(api.remarksFocusRequestId).toBe(0);
    act(() => {
      jest.advanceTimersByTime(overlayHostImeFocusDelay - overlayExitDuration);
    });
    expect(api.remarksFocusRequestId).toBe(1);
  });

  it('Cancel on time stops the chain and does not focus remarks', () => {
    const fields = filledExpense();
    let api!: UseGuidedTransactionEntryResult;
    act(() => {
      renderer.create(
        <Harness
          mode="blank"
          fields={fields}
          hasSubs={() => false}
          bind={(next) => {
            api = next;
          }}
        />,
      );
    });
    act(() => {
      jest.advanceTimersByTime(overlayExitDuration);
    });
    expect(api.typeOpenRequestId).toBe(1);

    act(() => {
      api.completeStep('type', { type: 'expense' });
    });
    act(() => {
      jest.advanceTimersByTime(overlayExitDuration);
    });
    expect(api.dateOpenRequestId).toBe(1);

    act(() => {
      api.completeStep('date');
    });
    act(() => {
      jest.advanceTimersByTime(overlayExitDuration);
    });
    expect(api.timeOpenRequestId).toBe(1);

    act(() => {
      api.dismissStep('time');
    });
    act(() => {
      jest.advanceTimersByTime(overlayExitDuration);
    });
    expect(api.remarksFocusRequestId).toBe(0);
    expect(api.categoryOpenRequestId).toBe(0);
  });

  it('Clear / confirm on time continues to category (Cancel is the stop path)', () => {
    const fields = filledExpense();
    let api!: UseGuidedTransactionEntryResult;
    act(() => {
      renderer.create(
        <Harness
          mode="blank"
          fields={fields}
          hasSubs={() => false}
          bind={(next) => {
            api = next;
          }}
        />,
      );
    });
    act(() => {
      jest.advanceTimersByTime(overlayExitDuration);
    });
    act(() => {
      api.completeStep('type', { type: 'expense' });
    });
    act(() => {
      jest.advanceTimersByTime(overlayExitDuration);
    });
    act(() => {
      api.completeStep('date');
    });
    act(() => {
      jest.advanceTimersByTime(overlayExitDuration);
    });
    expect(api.timeOpenRequestId).toBe(1);

    act(() => {
      api.completeStep('time');
    });
    act(() => {
      jest.advanceTimersByTime(overlayExitDuration);
    });
    expect(api.categoryOpenRequestId).toBe(1);
    expect(api.remarksFocusRequestId).toBe(0);
  });
});
