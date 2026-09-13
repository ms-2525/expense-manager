/**
 * Single-field overlay popups: no redundant tap (field autofocuses once the
 * sheet has landed), and no keyboard-behind-card (never focused on mount).
 */

import React from 'react';
import { TextInput } from 'react-native';
import renderer, { act } from 'react-test-renderer';

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

import {
  OVERLAY_NATIVE_SHOW_FALLBACK_MS,
  useOverlayFieldReady,
} from '../overlaySheetReady';
import { OverlayAutofocusField } from '../OverlayAutofocusField';

describe('OverlayAutofocusField', () => {
  it('holds layout without a focusable input while not ready', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <OverlayAutofocusField
          ready={false}
          label="Name"
          value=""
          onChangeText={() => {}}
        />,
      );
    });
    expect(tree!.root.findAllByType(TextInput)).toHaveLength(0);
    // Label still shows so the popup does not look empty while waiting.
    expect(tree!.root.findByProps({ children: 'Name' })).toBeTruthy();
  });

  it('mounts an autofocused input once ready', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <OverlayAutofocusField
          ready
          label="Name"
          value=""
          onChangeText={() => {}}
        />,
      );
    });
    expect(tree!.root.findByType(TextInput).props.autoFocus).toBe(true);
  });
});

function Probe({ visible }: { visible: boolean }) {
  const ready = useOverlayFieldReady(visible);
  return <>{ready ? 'ready' : 'waiting'}</>;
}

describe('useOverlayFieldReady', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('flips after the overlay window-up fallback, and resets on close', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<Probe visible />);
    });
    expect(tree!.toJSON()).toBe('waiting');
    act(() => {
      jest.advanceTimersByTime(OVERLAY_NATIVE_SHOW_FALLBACK_MS);
    });
    expect(tree!.toJSON()).toBe('ready');
    act(() => {
      tree!.update(<Probe visible={false} />);
    });
    expect(tree!.toJSON()).toBe('waiting');
  });

  it('stays waiting while the popup never opens', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<Probe visible={false} />);
    });
    act(() => {
      jest.advanceTimersByTime(OVERLAY_NATIVE_SHOW_FALLBACK_MS * 2);
    });
    expect(tree!.toJSON()).toBe('waiting');
  });
});
