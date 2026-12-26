/**
 * Overlay content-ready gate.
 *
 * `CenteredOverlay` provides `true` only after the native Modal window is up
 * and its enter motion has finished. Single-field popups wait for this before
 * focusing, so the keyboard event lands outside the IME resize lock.
 *
 * Default `true` keeps standalone renders (unit tests / non-overlay hosts)
 * working; every real overlay wraps its children in the provider.
 */

import { createContext, useContext } from 'react';

const OverlayContentReadyContext = createContext(true);

export const OverlayContentReadyProvider =
  OverlayContentReadyContext.Provider;

export function useOverlayContentReady(): boolean {
  return useContext(OverlayContentReadyContext);
}
