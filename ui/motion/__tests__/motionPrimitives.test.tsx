import renderer, { act } from 'react-test-renderer';
import { Text } from 'react-native';

import { SwapFadeView } from '@/ui/motion/SwapFadeView';
import { modalWaitsForShow } from '@/ui/motion/useModalShowFade';

describe('SwapFadeView', () => {
  it('renders children and updates them when swapKey changes', () => {
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <SwapFadeView swapKey="a">
          <Text>First</Text>
        </SwapFadeView>,
      );
    });
    expect(
      tree.root.findAllByType(Text).map((node) => node.props.children),
    ).toEqual(['First']);

    act(() => {
      tree.update(
        <SwapFadeView swapKey="b">
          <Text>Second</Text>
        </SwapFadeView>,
      );
    });
    expect(tree.root.findAllByType(Text)[0].props.children).toBe('Second');
  });
});

describe('modalWaitsForShow', () => {
  it('waits for native Modal onShow on phone, not in web/Jest', () => {
    expect(modalWaitsForShow('android', 'production')).toBe(true);
    expect(modalWaitsForShow('ios', 'production')).toBe(true);
    expect(modalWaitsForShow('web', 'production')).toBe(false);
    expect(modalWaitsForShow('android', 'test')).toBe(false);
  });
});
