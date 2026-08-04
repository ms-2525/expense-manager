/**
 * WarningDialog detail rows must keep labels visible when values are long
 * (cashback delete: "None (value is copied onto each transaction)").
 */

import React from 'react';
import { Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { WarningDialog } from '@/ui/components/WarningDialog';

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
      <View testID="overlay">
        {children}
        {footer}
      </View>
    ),
  };
});

jest.mock('@/ui/components/Button', () => {
  const React = require('react');
  const { Text } = require('react-native');
  return {
    Button: ({ label }: { label: string }) => <Text>{label}</Text>,
  };
});

describe('WarningDialog details', () => {
  it('shows both detail labels when the impact value is long', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <WarningDialog
          visible
          tone="danger"
          title="Delete this cashback rate?"
          message="Remove 1%? Saved transactions keep their own percentage."
          details={[
            { label: 'Rate', value: '1%' },
            {
              label: 'Transactions',
              value: 'None (value is copied onto each transaction)',
            },
          ]}
          footnote="This cannot be undone."
          cancelLabel="Keep rate"
          confirmLabel="Delete rate"
          confirmDestructive
          onCancel={() => {}}
          onConfirm={() => {}}
        />,
      );
    });

    const texts = tree!.root
      .findAllByType(Text)
      .map((n) => n.props.children)
      .flat()
      .map(String);

    expect(texts).toEqual(
      expect.arrayContaining([
        'Rate',
        '1%',
        'Transactions',
        'None (value is copied onto each transaction)',
        'Keep rate',
        'Delete rate',
      ]),
    );
  });
});
