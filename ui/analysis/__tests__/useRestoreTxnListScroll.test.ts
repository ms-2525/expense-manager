import { createElement, useEffect } from 'react';
import renderer, { act } from 'react-test-renderer';

import { useRestoreTxnListScroll } from '../useRestoreTxnListScroll';

function Harness({
  onReady,
}: {
  onReady: (api: ReturnType<typeof useRestoreTxnListScroll>) => void;
}) {
  const api = useRestoreTxnListScroll();
  useEffect(() => {
    onReady(api);
  }, [api, onReady]);
  return null;
}

describe('useRestoreTxnListScroll', () => {
  it('does not scroll until content is tall enough, then applies once', () => {
    let api: ReturnType<typeof useRestoreTxnListScroll> | null = null;
    act(() => {
      renderer.create(
        createElement(Harness, {
          onReady: (next) => {
            api = next;
          },
        }),
      );
    });
    if (api == null) throw new Error('hook did not mount');
    const restore = api as ReturnType<typeof useRestoreTxnListScroll>;

    act(() => {
      restore.handleScroll({
        nativeEvent: { contentOffset: { y: 360, x: 0 } },
      } as never);
      restore.captureBeforePush();
    });

    const scrollTo = jest.fn();
    act(() => {
      restore.tryRestore(scrollTo, 80);
    });
    expect(scrollTo).not.toHaveBeenCalled();

    act(() => {
      restore.tryRestore(scrollTo, 400);
    });
    expect(scrollTo).toHaveBeenCalledTimes(1);
    expect(scrollTo).toHaveBeenCalledWith(360);

    act(() => {
      restore.tryRestore(scrollTo, 400);
    });
    expect(scrollTo).toHaveBeenCalledTimes(1);
  });
});
