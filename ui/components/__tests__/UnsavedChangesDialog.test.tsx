import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { Button } from '@/ui/components/Button';
import { UnsavedChangesDialog } from '@/ui/components/UnsavedChangesDialog';

jest.mock('@/ui/components/CenteredOverlay', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    CenteredOverlay: ({
      children,
      footer,
    }: {
      children: React.ReactNode;
      footer?: React.ReactNode;
    }) => (
      <View>
        {children}
        {footer}
      </View>
    ),
  };
});

describe('UnsavedChangesDialog', () => {
  it('paints Keep editing as primary and Discard as solid danger', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <UnsavedChangesDialog
          visible
          onKeepEditing={() => {}}
          onDiscard={() => {}}
        />,
      );
    });

    const buttons = tree!.root.findAllByType(Button);
    expect(buttons).toHaveLength(2);
    expect(buttons[0].props.label).toBe('Keep editing');
    expect(buttons[0].props.variant).toBe('primary');
    expect(buttons[1].props.label).toBe('Discard');
    expect(buttons[1].props.variant).toBe('danger');
    expect(buttons[1].props.filled).toBe(true);
  });
});
