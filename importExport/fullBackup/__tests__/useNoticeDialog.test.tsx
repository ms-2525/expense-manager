import React from 'react';
import { Text, View } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';

jest.mock('@/ui/components/WarningDialog', () => {
  const ReactLib = require('react');
  const { Text: RNText, View: RNView } = require('react-native');
  return {
    WarningDialog: ({
      visible,
      title,
      message,
    }: {
      visible: boolean;
      title: string;
      message: string;
    }) =>
      visible
        ? ReactLib.createElement(
            RNView,
            null,
            ReactLib.createElement(RNText, null, title),
            ReactLib.createElement(RNText, null, message),
          )
        : null,
  };
});

type Api = ReturnType<typeof useNoticeDialog>;
let api: Api;

function Harness() {
  api = useNoticeDialog();
  return (
    <View>
      <Text>ready</Text>
      {api.noticeDialog}
    </View>
  );
}

function allText(tree: renderer.ReactTestRenderer): string {
  return tree.root
    .findAllByType(Text)
    .map((node) => String(node.props.children))
    .join('\n');
}

describe('useNoticeDialog.showError', () => {
  it('falls back when an Error has an empty or blank message', async () => {
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(<Harness />);
    });
    await act(async () => {
      api.showError('Failed', new Error(''), 'Use this fallback.');
    });
    expect(allText(tree)).toContain('Use this fallback.');

    await act(async () => {
      api.showError('Failed', new Error('   '), 'Blank fallback.');
    });
    expect(allText(tree)).toContain('Blank fallback.');
  });

  it('uses the Error message when present', async () => {
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(<Harness />);
    });
    await act(async () => {
      api.showError('Failed', new Error('disk full'), 'Fallback');
    });
    expect(allText(tree)).toContain('disk full');
    expect(allText(tree)).not.toContain('Fallback');
  });
});
