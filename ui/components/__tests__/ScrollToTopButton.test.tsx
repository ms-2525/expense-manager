import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { ScrollToTopButton } from '@/ui/components/ScrollToTopButton';

describe('ScrollToTopButton', () => {
  it('renders only when visible and fires onPress', () => {
    let hidden!: renderer.ReactTestRenderer;
    act(() => {
      hidden = renderer.create(
        <ScrollToTopButton visible={false} onPress={() => {}} />,
      );
    });
    expect(hidden.toJSON()).toBeNull();
    act(() => hidden.unmount());

    const onPress = jest.fn();
    let shown!: renderer.ReactTestRenderer;
    act(() => {
      shown = renderer.create(
        <ScrollToTopButton visible onPress={onPress} />,
      );
    });
    const button = shown.root.findByProps({
      accessibilityLabel: 'Scroll to top',
    });
    act(() => button.props.onPress());
    expect(onPress).toHaveBeenCalledTimes(1);
    act(() => shown.unmount());
  });
});
