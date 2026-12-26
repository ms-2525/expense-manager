/**
 * Single-field overlay popups: the input stays mounted from the first frame
 * (tappable immediately, visible through exit), and autofocus runs only after
 * the enclosing overlay content is ready.
 */

import React from 'react';
import { TextInput } from 'react-native';
import renderer, { act } from 'react-test-renderer';

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

const mockFocusCancel = jest.fn();
const mockFocusHostTextInput = jest.fn((_input: unknown) => mockFocusCancel);

jest.mock('@/ui/components/focusHostTextInput', () => ({
  focusHostTextInput: (input: unknown) =>
    mockFocusHostTextInput(input),
}));

import { OverlayContentReadyProvider } from '../overlayContentReady';
import { OverlayAutofocusField } from '../OverlayAutofocusField';

function renderField(
  ready: boolean,
  props: Partial<React.ComponentProps<typeof OverlayAutofocusField>> = {},
) {
  let tree!: renderer.ReactTestRenderer;
  act(() => {
    tree = renderer.create(
      <OverlayContentReadyProvider value={ready}>
        <OverlayAutofocusField
          label="Name"
          value=""
          onChangeText={() => {}}
          {...props}
        />
      </OverlayContentReadyProvider>,
    );
  });
  return tree;
}

describe('OverlayAutofocusField', () => {
  beforeEach(() => {
    mockFocusHostTextInput.mockClear();
    mockFocusCancel.mockClear();
  });

  it('keeps the real field mounted (and tappable) before the overlay is ready', () => {
    const tree = renderField(false);
    const input = tree.root.findByType(TextInput);
    expect(input.props.autoFocus).toBeUndefined();
    expect(mockFocusHostTextInput).not.toHaveBeenCalled();
  });

  it('focuses through the Android-safe retry once the overlay content is ready', () => {
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <OverlayContentReadyProvider value={false}>
          <OverlayAutofocusField label="Name" value="" onChangeText={() => {}} />
        </OverlayContentReadyProvider>,
      );
    });
    expect(mockFocusHostTextInput).not.toHaveBeenCalled();
    act(() => {
      tree.update(
        <OverlayContentReadyProvider value>
          <OverlayAutofocusField label="Name" value="" onChangeText={() => {}} />
        </OverlayContentReadyProvider>,
      );
    });
    expect(mockFocusHostTextInput).toHaveBeenCalledTimes(1);
    expect(mockFocusHostTextInput).toHaveBeenCalledWith(expect.anything());
  });

  it('cancels the focus retry when the overlay closes or unmounts', () => {
    const tree = renderField(true);
    expect(mockFocusHostTextInput).toHaveBeenCalledTimes(1);
    act(() => {
      tree.unmount();
    });
    expect(mockFocusCancel).toHaveBeenCalledTimes(1);
  });

  it('does not focus a read-only field', () => {
    renderField(true, { editable: false });
    expect(mockFocusHostTextInput).not.toHaveBeenCalled();
  });

  it('is ready by default outside an overlay provider (unit tests / standalone)', () => {
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <OverlayAutofocusField label="Name" value="" onChangeText={() => {}} />,
      );
    });
    expect(mockFocusHostTextInput).toHaveBeenCalledTimes(1);
    act(() => {
      tree.unmount();
    });
  });
});
