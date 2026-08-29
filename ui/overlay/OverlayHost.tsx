/**
 * App-root portal for Modals / full-screen overlays.
 *
 * Invariant (Android Fabric): never mount `Modal` under KeyboardAwareScroll,
 * Sortable lists, or other clipping parents. Those reparent children and crash:
 *   addViewAt → "The specified child already has a parent"
 *
 * `OverlayPortal` teleports its children next to the app tree (not under a
 * screen ScrollView). All current portals wrap RN `Modal`, which opens its own
 * native window — so we must **not** wrap them in an absoluteFill host.
 * An empty (or Modal-only) absoluteFill layer has stolen form-footer
 * Cancel/Delete/Save taps on some Android Fabric builds even with
 * `pointerEvents="box-none"`.
 *
 * Consumers: `CenteredOverlay`, `AmountCalculator`, `AttachmentFullscreen`,
 * PIN lock shell.
 */

import {
  createContext,
  useCallback,
  useContext,
  useId,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { View } from 'react-native';

type PortalMap = Map<string, ReactNode>;

type OverlayHostApi = {
  setPortal: (id: string, node: ReactNode | null) => void;
};

const OverlayHostContext = createContext<OverlayHostApi | null>(null);

export function OverlayHostProvider({ children }: { children: ReactNode }) {
  const [portals, setPortals] = useState<PortalMap>(() => new Map());

  const setPortal = useCallback((id: string, node: ReactNode | null) => {
    setPortals((prev) => {
      if (node == null) {
        if (!prev.has(id)) return prev;
        const next = new Map(prev);
        next.delete(id);
        return next;
      }
      const next = new Map(prev);
      next.set(id, node);
      return next;
    });
  }, []);

  const api = useMemo(() => ({ setPortal }), [setPortal]);

  const entries = useMemo(() => [...portals.entries()], [portals]);

  return (
    <OverlayHostContext.Provider value={api}>
      {children}
      {/*
        Sibling of the whole app tree — never under a screen ScrollView / KASV.
        No absoluteFill wrapper: Modals do not need layout space, and a
        full-screen host (even empty + box-none) steals form-footer taps.
      */}
      {entries.map(([id, node]) => (
        <View key={id} collapsable={false} pointerEvents="box-none">
          {node}
        </View>
      ))}
    </OverlayHostContext.Provider>
  );
}

/**
 * Renders `children` into {@link OverlayHostProvider} instead of the local tree.
 * Without a provider (unit tests), falls back to in-place render.
 */
export function OverlayPortal({ children }: { children: ReactNode }) {
  const api = useContext(OverlayHostContext);
  const id = useId();

  // Update the portaled node without tearing the host slot down. Clearing the
  // slot on every children identity change remounts the Modal and skips
  // CenteredOverlay enter/exit (heavy lists look like they have no animation).
  useLayoutEffect(() => {
    if (!api) return;
    api.setPortal(id, children);
  }, [api, id, children]);

  useLayoutEffect(() => {
    if (!api) return;
    return () => {
      api.setPortal(id, null);
    };
  }, [api, id]);

  if (!api) {
    return <>{children}</>;
  }

  return null;
}
