/**
 * App-wide soft-keyboard scroll (PRD / design-app).
 * Thin defaults on `react-native-keyboard-aware-scroll-view` — do not reimplement
 * measure/lift logic; tune library props here if needed.
 *
 * Android + Expo `softwareKeyboardLayoutMode: "resize"` (adjustResize):
 * The library's Android path *assumes adjustPan* — it only scrolls a small
 * "extra" amount after the system has already raised the focused field above
 * the keyboard. With resize the window shrinks but the field is **not** raised,
 * so bottom fields (e.g. transaction Remarks) scroll a little and stay under
 * the keyboard. We turn off that path and call `scrollToFocusedInput` after
 * the keyboard is shown so native scroll-to-keyboard runs with full offset.
 *
 * The library only grows bottom `keyboardSpace` when `enableAutomaticScroll` is
 * true — so with our Android override, bottom fields had no scroll room.
 * We add a keyboard-height spacer under the content, then scroll once it lays out.
 *
 * Newly mounted auto-focused fields (e.g. SMS Helper “+” chips) also trigger
 * a native pre-keyboard scroll-into-view, then our keyboardDidShow scroll —
 * two jumps. Call `useSuppressPreKeyboardFocusScroll()` before focusing those
 * **already-visible** inputs; we temporarily set `scrollEnabled={false}` so
 * only the post-keyboard scroll runs. Do **not** use it for guided Remarks —
 * that field is below the fold, and locking scroll keeps the IME closed.
 *
 * Nested lists (Remarks suggestions): do **not** set this scroll `scrollEnabled={false}`
 * while the panel is open — on Android that also stops the inner list. Isolation is
 * RNGH `ScrollView` on the list (`disallowInterruption`), not a parent lock.
 *
 * Only acts when the focused input is a descendant of this scroll view so
 * portaled overlays (CenteredOverlay search/type fields) and sibling stack
 * routes (e.g. `/transactions/search` while the form stays mounted) do not
 * fight the form. Never call `scrollToFocusedInput` without that check —
 * measuring a foreign field logs "Error measuring text field" on Android.
 *
 * Fabric: never nest `Modal` under this scroll (use OverlayPortal via
 * CenteredOverlay / AmountCalculator). removeClippedSubviews is forced off —
 * ReactClippingViewManager reparent races were the addViewAt crash.
 *
 * Android contentContainerStyle: the library reads `.paddingBottom` off a plain
 * object and appends `{ paddingBottom: n + keyboardSpace }` last. Arrays / style
 * IDs make that read `undefined` → paddingBottom 0 and flush list ends. Always
 * flatten via {@link flattenKeyboardAwareContentStyle} before handing off.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  findNodeHandle,
  Keyboard,
  Platform,
  TextInput,
  UIManager,
  View,
} from 'react-native';
import {
  KeyboardAwareScrollView,
  type KeyboardAwareScrollViewProps,
} from 'react-native-keyboard-aware-scroll-view';

import { flattenKeyboardAwareContentStyle } from '@/ui/components/flattenKeyboardAwareContentStyle';

export type KeyboardAwareScrollProps = KeyboardAwareScrollViewProps;

/** Library default; kept explicit so Android focus offset matches the iOS path. */
const DEFAULT_EXTRA_HEIGHT = 75;

/** Failsafe so scroll never stays locked if keyboard never shows. */
const FOCUS_SCROLL_LOCK_MS = 1500;

/**
 * RN's legacy bridge calls `viewIsDescendantOf` back with a boolean; Fabric
 * (`BridgelessUIManager`) calls back with `[isAncestor]`. An array is always
 * truthy — normalizing here stops foreign inputs (overlay TextFields) from
 * being measured, which logs "Error measuring text field".
 */
export function isDescendantResult(
  result: boolean | readonly boolean[],
): boolean {
  return Array.isArray(result) ? result[0] === true : result === true;
}

type ScrollResponderLike = {
  getInnerViewNode?: () => number | null | undefined;
};

type FocusScrollLockApi = {
  /**
   * Block native scroll-into-view until the keyboard is shown (or timeout).
   * Returns a release function for unmount/cancel cleanup.
   */
  suppressPreKeyboardFocusScroll: () => () => void;
};

const FocusScrollLockContext = createContext<FocusScrollLockApi | null>(null);

/**
 * For inputs that mount and focus immediately (inline “add” fields).
 * No-ops when not under KeyboardAwareScroll or on iOS.
 */
export function useSuppressPreKeyboardFocusScroll(): () => () => void {
  const api = useContext(FocusScrollLockContext);
  return useCallback(() => {
    if (!api) return () => {};
    return api.suppressPreKeyboardFocusScroll();
  }, [api]);
}

/**
 * Scroll view that keeps the focused field above the soft keyboard.
 * Android is opt-in on the library — we enable it here for the whole app.
 */
export function KeyboardAwareScroll({
  enableOnAndroid = true,
  // See file header: library Android auto-scroll is wrong under adjustResize.
  enableAutomaticScroll = Platform.OS !== 'android',
  keyboardShouldPersistTaps = 'handled',
  showsVerticalScrollIndicator = false,
  overScrollMode = 'never',
  bounces = false,
  extraScrollHeight = 24,
  extraHeight = DEFAULT_EXTRA_HEIGHT,
  keyboardOpeningTime = 0,
  // Keep scroll position on dismiss — long screens (SMS Helper) must not jump to top.
  enableResetScrollToCoords = false,
  scrollEnabled: scrollEnabledProp = true,
  // Caller may pass removeClippedSubviews; we always win with false after ...rest.
  removeClippedSubviews: _ignoredRemoveClipped,
  contentContainerStyle,
  children,
  ...rest
}: KeyboardAwareScrollProps) {
  const scrollRef = useRef<KeyboardAwareScrollView>(null);
  const extraScrollHeightRef = useRef(extraScrollHeight);
  const extraHeightRef = useRef(extraHeight);
  extraScrollHeightRef.current = extraScrollHeight;
  extraHeightRef.current = extraHeight;

  const resolvedContentStyle = useMemo(
    () => flattenKeyboardAwareContentStyle(contentContainerStyle),
    [contentContainerStyle],
  );

  const lockCountRef = useRef(0);
  const [focusScrollLocked, setFocusScrollLocked] = useState(false);
  /**
   * Extra content height while the keyboard is open so bottom fields can scroll
   * into the remaining viewport (library skips this when automatic scroll is off).
   */
  const [keyboardScrollRoom, setKeyboardScrollRoom] = useState(0);
  const scrollAfterRoomRef = useRef(false);
  const scrollFocusedIntoViewRef = useRef<() => void>(() => {});

  const clearFocusScrollLock = useCallback(() => {
    if (lockCountRef.current === 0) return;
    lockCountRef.current = 0;
    setFocusScrollLocked(false);
  }, []);

  const suppressPreKeyboardFocusScroll = useCallback(() => {
    if (Platform.OS !== 'android') {
      return () => {};
    }
    lockCountRef.current += 1;
    setFocusScrollLocked(true);
    let released = false;
    const release = () => {
      if (released) return;
      released = true;
      lockCountRef.current = Math.max(0, lockCountRef.current - 1);
      if (lockCountRef.current === 0) {
        setFocusScrollLocked(false);
      }
    };
    const timer = setTimeout(release, FOCUS_SCROLL_LOCK_MS);
    return () => {
      clearTimeout(timer);
      release();
    };
  }, []);

  const focusLockApi = useMemo<FocusScrollLockApi>(
    () => ({
      suppressPreKeyboardFocusScroll,
    }),
    [suppressPreKeyboardFocusScroll],
  );

  useEffect(() => {
    if (Platform.OS !== 'android' || !enableOnAndroid) {
      return;
    }

    const scrollFocusedIntoView = () => {
      const input = TextInput.State.currentlyFocusedInput?.();
      if (input == null) return;
      // currentlyFocusedInput() is a host instance; RN's findNodeHandle typings lag Fabric.
      const node = findNodeHandle(input as never);
      if (node == null) return;

      const responder = scrollRef.current?.getScrollResponder?.() as
        | ScrollResponderLike
        | undefined
        | null;
      const inner = responder?.getInnerViewNode?.();
      // Never measure a foreign TextInput (e.g. search screen focused while this
      // form scroll is still mounted under the stack) — that logs
      // "Error measuring text field" from scrollToFocusedInput.
      if (inner == null) return;

      // Same guard as the library: ignore focused inputs in portaled Modals /
      // sibling routes. viewIsDescendantOf exists at runtime; typings omit it.
      // Fabric calls back with `[isAncestor]` — normalize via
      // `isDescendantResult` or the array truthy check always lets it through.
      const ui = UIManager as typeof UIManager & {
        viewIsDescendantOf?: (
          reactTag: number,
          ancestorReactTag: number,
          callback: (result: boolean | readonly boolean[]) => void,
        ) => void;
      };
      if (!ui.viewIsDescendantOf) return;
      ui.viewIsDescendantOf(node, inner, (result) => {
        if (isDescendantResult(result)) runScrollToFocused(node);
      });
    };

    scrollFocusedIntoViewRef.current = scrollFocusedIntoView;

    const runScrollToFocused = (node: number) => {
      const offset =
        (extraHeightRef.current ?? DEFAULT_EXTRA_HEIGHT) +
        (extraScrollHeightRef.current ?? 0);
      scrollRef.current?.scrollToFocusedInput(node, offset, 0);
    };

    const subShow = Keyboard.addListener('keyboardDidShow', (e) => {
      // Unlock first so programmatic scroll is allowed after the spacer lays out.
      clearFocusScrollLock();
      const kbHeight = e.endCoordinates?.height ?? 0;
      // Breathing room above the keyboard edge (field not glued to the bottom).
      const room =
        kbHeight +
        (extraHeightRef.current ?? DEFAULT_EXTRA_HEIGHT) +
        (extraScrollHeightRef.current ?? 0);
      scrollAfterRoomRef.current = true;
      setKeyboardScrollRoom(room);
      // If room was already at this height, layout may not re-run — scroll next frame.
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          if (scrollAfterRoomRef.current) {
            scrollAfterRoomRef.current = false;
            scrollFocusedIntoView();
          }
        });
      });
    });

    const subHide = Keyboard.addListener('keyboardDidHide', () => {
      clearFocusScrollLock();
      scrollAfterRoomRef.current = false;
      setKeyboardScrollRoom(0);
    });

    return () => {
      subShow.remove();
      subHide.remove();
    };
  }, [clearFocusScrollLock, enableOnAndroid]);

  // Prefer scrolling after the keyboard spacer is committed to layout.
  useLayoutEffect(() => {
    if (keyboardScrollRoom <= 0 || !scrollAfterRoomRef.current) return;
    scrollAfterRoomRef.current = false;
    scrollFocusedIntoViewRef.current();
  }, [keyboardScrollRoom]);

  const scrollEnabled =
    scrollEnabledProp !== false && !focusScrollLocked;

  return (
    <FocusScrollLockContext.Provider value={focusLockApi}>
      <KeyboardAwareScrollView
        ref={scrollRef}
        enableOnAndroid={enableOnAndroid}
        enableAutomaticScroll={enableAutomaticScroll}
        enableResetScrollToCoords={enableResetScrollToCoords}
        keyboardShouldPersistTaps={keyboardShouldPersistTaps}
        showsVerticalScrollIndicator={showsVerticalScrollIndicator}
        overScrollMode={overScrollMode}
        bounces={bounces}
        extraScrollHeight={extraScrollHeight}
        extraHeight={extraHeight}
        keyboardOpeningTime={keyboardOpeningTime}
        {...rest}
        contentContainerStyle={resolvedContentStyle}
        removeClippedSubviews={false}
        // After ...rest so a caller scrollEnabled cannot re-enable during lock.
        scrollEnabled={scrollEnabled}
      >
        {children as ReactNode}
        {keyboardScrollRoom > 0 ? (
          <View
            style={{ height: keyboardScrollRoom }}
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          />
        ) : null}
      </KeyboardAwareScrollView>
    </FocusScrollLockContext.Provider>
  );
}
