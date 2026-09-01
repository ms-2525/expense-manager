/**
 * Android IME duplicates / ghost-keys when a later render writes a stale
 * `value` over text the user already typed. nativeTextWrite is the seam.
 */

import { nativeTextWrite } from '@/ui/components/bufferedTextInput';

describe('nativeTextWrite', () => {
  it('ignores a parent echo of the last keystroke (caught up)', () => {
    expect(
      nativeTextWrite({
        parentValue: 'ab',
        lastEmitted: 'ab',
        pendingFromUser: true,
      }),
    ).toEqual({ apply: null, catchUp: true });
  });

  it('does not write a stale parent while a newer keystroke is in flight', () => {
    expect(
      nativeTextWrite({
        parentValue: 'a',
        lastEmitted: 'ab',
        pendingFromUser: true,
      }),
    ).toEqual({ apply: null, catchUp: false });
  });

  it('does not write a stale parent after a delete that JS has not echoed', () => {
    expect(
      nativeTextWrite({
        parentValue: 'ab',
        lastEmitted: 'a',
        pendingFromUser: true,
      }),
    ).toEqual({ apply: null, catchUp: false });
  });

  it('applies an external clear after typing has settled', () => {
    expect(
      nativeTextWrite({
        parentValue: '',
        lastEmitted: 'milk',
        pendingFromUser: false,
      }),
    ).toEqual({ apply: '', catchUp: false });
  });

  it('applies a suggestion pick / SMS fill the field did not type', () => {
    expect(
      nativeTextWrite({
        parentValue: 'Ice Cream',
        lastEmitted: 'ice',
        pendingFromUser: false,
      }),
    ).toEqual({ apply: 'Ice Cream', catchUp: false });
  });

  it('does not treat a pending clear-race as an external write', () => {
    expect(
      nativeTextWrite({
        parentValue: '',
        lastEmitted: 'mi',
        pendingFromUser: true,
      }),
    ).toEqual({ apply: null, catchUp: false });
  });
});
