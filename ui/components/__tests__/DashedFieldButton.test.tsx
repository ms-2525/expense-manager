import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { CollapsedArchiveSection } from '@/ui/components/CollapsedArchiveSection';
import { DashedFieldButton } from '@/ui/components/DashedFieldButton';
import { LedgerLoadNextButton } from '@/ui/components/LedgerLoadNextButton';

describe('DashedFieldButton', () => {
  it('renders the label and fires onPress', () => {
    const onPress = jest.fn();
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <DashedFieldButton label="View all categories" onPress={onPress} />,
      );
    });

    const btn = tree!.root.findByType(DashedFieldButton);
    expect(btn.props.label).toBe('View all categories');
    act(() => {
      btn.props.onPress();
    });
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('is the Load next footer and Archive toggle', () => {
    const onLoad = jest.fn();
    const onToggle = jest.fn();
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <>
          <LedgerLoadNextButton pageSize={400} onPress={onLoad} />
          <CollapsedArchiveSection count={2} open={false} onToggle={onToggle}>
            {null}
          </CollapsedArchiveSection>
        </>,
      );
    });

    const fields = tree!.root.findAllByType(DashedFieldButton);
    expect(fields.map((n) => n.props.label)).toEqual([
      'Load next 400',
      'Show archive · 2',
    ]);
  });
});
