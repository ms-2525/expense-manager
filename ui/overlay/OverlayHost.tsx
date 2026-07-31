/**
 * App-root portal for Modals / full-screen overlays.
 *
 * Invariant (Android Fabric): never mount `Modal` under KeyboardAwareScroll,
 * Sortable lists, or other clipping parents. Those reparent children and crash:
 *   addViewAt → "The specified child already has a parent"
 *
 * `OverlayPortal` teleports its children to this host (sibling of the app tree).
 * `CenteredOverlay` and `AmountCalculator` always go through the portal.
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
import { StyleSheet, View } from 'react-native';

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
        pointerEvents box-none so empty host never steals taps.
      */}
      <View
        style={styles.host}
        pointerEvents="box-none"
        collapsable={false}
      >
        {entries.map(([id, node]) => (
          <View key={id} collapsable={false} pointerEvents="box-none">
            {node}
          </View>
        ))}
      </View>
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

  useLayoutEffect(() => {
    if (!api) return;
    api.setPortal(id, children);
    return () => {
      api.setPortal(id, null);
    };
  }, [api, id, children]);

  if (!api) {
    return <>{children}</>;
  }

  return null;
}

const styles = StyleSheet.create({
  host: {
    ...StyleSheet.absoluteFill,
    zIndex: 1000,
  },
});
