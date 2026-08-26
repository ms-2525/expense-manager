/**
 * Domain tests for fullscreen chrome rules.
 */

import {
  fullscreenChrome,
  MISSING_FILE_HINT,
  MISSING_FILE_LIST_LABEL,
} from '../fullscreenChrome';

describe('fullscreenChrome', () => {
  it('hides all actions on missing and shows hint', () => {
    expect(
      fullscreenChrome({
        presence: 'missing',
        context: 'form',
        planTier: 'subscribed',
      }),
    ).toEqual({
      showShare: false,
      showDelete: false,
      showOpen: false,
      showRename: false,
      showMissingHint: true,
    });
    expect(MISSING_FILE_HINT).toMatch(/Settings/i);
    expect(MISSING_FILE_LIST_LABEL).toMatch(/not on this phone/i);
  });

  it('shows Delete only on form when subscribed', () => {
    expect(
      fullscreenChrome({
        presence: 'present',
        context: 'form',
        planTier: 'subscribed',
      }).showDelete,
    ).toBe(true);
    expect(
      fullscreenChrome({
        presence: 'present',
        context: 'form',
        planTier: 'free',
      }).showDelete,
    ).toBe(false);
    expect(
      fullscreenChrome({
        presence: 'present',
        context: 'detail',
        planTier: 'subscribed',
      }).showDelete,
    ).toBe(false);
    expect(
      fullscreenChrome({
        presence: 'present',
        context: 'index',
        planTier: 'subscribed',
      }).showDelete,
    ).toBe(false);
  });

  it('shows Rename on any present-file preview, not missing', () => {
    expect(
      fullscreenChrome({
        presence: 'present',
        context: 'form',
        planTier: 'free',
      }).showRename,
    ).toBe(true);
    expect(
      fullscreenChrome({
        presence: 'present',
        context: 'index',
        planTier: 'subscribed',
      }).showRename,
    ).toBe(true);
    expect(
      fullscreenChrome({
        presence: 'present',
        context: 'detail',
        planTier: 'subscribed',
      }).showRename,
    ).toBe(true);
  });
});
