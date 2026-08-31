import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { Text } from 'react-native';

import {
  CASHBACK_APPLY_ICON,
  CASHBACK_EARN_EMPTY_ICON,
  CASHBACK_RATES_EMPTY_ICON,
  CashbackRatesHeaderMark,
} from '../cashbackPageIcons';

describe('cashbackPageIcons', () => {
  it('maps each cashback destination instead of a generic gift', () => {
    expect(CASHBACK_APPLY_ICON).toBe('pricetag-outline');
    expect(CASHBACK_EARN_EMPTY_ICON).toBe('cash-outline');
    expect(CASHBACK_RATES_EMPTY_ICON).toBe('pricetags-outline');
  });

  it('renders a % mark for the Cashback rates header ring', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<CashbackRatesHeaderMark />);
    });

    const labels = tree!.root
      .findAllByType(Text)
      .map((node) => node.props.children);
    expect(labels).toContain('%');
  });
});
