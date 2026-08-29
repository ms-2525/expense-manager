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
 * inputs; we temporarily set `scrollEnabled={false}` so only the post-keyboard
 * scroll runs.
 *
 * Fields with UI below the input (Remarks suggestions) call
 * `useFocusBelowInputScrollExtra()` so scroll clearance includes that region.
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

/** Extra clearance below the focused input (e.g. Remarks suggestion list). */
type FocusBelowInputScrollApi = {
  setFocusBelowInputExtra: (px: number) => void;
};

const FocusScrollLockContext = createContext<FocusScrollLockApi | null>(null);
const FocusBelowInputScrollContext =
  createContext<FocusBelowInputScrollApi | null>(null);

/** Sum passed to `scrollToFocusedInput` — exported for unit tests. */
export function keyboardFocusScrollOffset(
  extraHeight: number,
  extraScrollHeight: number,
  focusBelowInputExtra: number,
): number {
  return extraHeight + extraScrollHeight + focusBelowInputExtra;
}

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
 * Report pixels rendered below the focused input so keyboard scroll keeps
 * that region above the soft keyboard (Remarks suggestions). No-op outside
 * KeyboardAwareScroll.
 */
export function useFocusBelowInputScrollExtra(): (px: number) => void {
  const api = useContext(FocusBelowInputScrollContext);
  return useCallback(
    (px: number) => {
      api?.setFocusBelowInputExtra(px);
    },
    [api],
  );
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
  /** Pixels below focused input (Remarks dropdown) added to scroll offset. */
  const focusBelowInputExtraRef = useRef(0);
  const [focusBelowInputExtra, setFocusBelowInputExtraState] = useState(0);
  const keyboardOpenRef = useRef(false);
  const lastKeyboardHeightRef = useRef(0);
  /**
   * Extra content height while the keyboard is open so bottom fields can scroll
   * into the remaining viewport (library skips this when automatic scroll is off).
   */
  const [keyboardScrollRoom, setKeyboardScrollRoom] = useState(0);
  const scrollAfterRoomRef = useRef(false);
  const scrollFocusedIntoViewRef = useRef<() => void>(() => {});

  const setFocusBelowInputExtra = useCallback((px: number) => {
    const next = Math.max(0, Math.round(px));
    if (focusBelowInputExtraRef.current === next) return;
    focusBelowInputExtraRef.current = next;
    setFocusBelowInputExtraState(next);
  }, []);

  const keyboardScrollRoomFor = useCallback(
    (keyboardHeight: number) =>
      keyboardHeight +
      keyboardFocusScrollOffset(
        extraHeightRef.current ?? DEFAULT_EXTRA_HEIGHT,
        extraScrollHeightRef.current ?? 0,
        focusBelowInputExtraRef.current,
      ),
    [],
  );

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
    () => ({ suppressPreKeyboardFocusScroll }),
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
      const ui = UIManager as typeof UIManager & {
        viewIsDescendantOf?: (
          reactTag: number,
          ancestorReactTag: number,
          callback: (isAncestor: boolean) => void,
        ) => void;
      };
      if (!ui.viewIsDescendantOf) return;
      ui.viewIsDescendantOf(node, inner, (isAncestor) => {
        if (isAncestor) runScrollToFocused(node);
      });
    };

    scrollFocusedIntoViewRef.current = scrollFocusedIntoView;

    const runScrollToFocused = (node: number) => {
      const offset = keyboardFocusScrollOffset(
        extraHeightRef.current ?? DEFAULT_EXTRA_HEIGHT,
        extraScrollHeightRef.current ?? 0,
        focusBelowInputExtraRef.current,
      );
      scrollRef.current?.scrollToFocusedInput(node, offset, 0);
    };

    const subShow = Keyboard.addListener('keyboardDidShow', (e) => {
      // Unlock first so programmatic scroll is allowed after the spacer lays out.
      clearFocusScrollLock();
      const kbHeight = e.endCoordinates?.height ?? 0;
      keyboardOpenRef.current = true;
      lastKeyboardHeightRef.current = kbHeight;
      scrollAfterRoomRef.current = true;
      setKeyboardScrollRoom(keyboardScrollRoomFor(kbHeight));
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
      keyboardOpenRef.current = false;
      lastKeyboardHeightRef.current = 0;
      focusBelowInputExtraRef.current = 0;
      setFocusBelowInputExtraState(0);
      scrollAfterRoomRef.current = false;
      setKeyboardScrollRoom(0);
    });

    return () => {
      subShow.remove();
      subHide.remove();
    };
  }, [clearFocusScrollLock, enableOnAndroid, keyboardScrollRoomFor]);

  // Prefer scrolling after the keyboard spacer is committed to layout.
  useLayoutEffect(() => {
    if (keyboardScrollRoom <= 0 || !scrollAfterRoomRef.current) return;
    scrollAfterRoomRef.current = false;
    scrollFocusedIntoViewRef.current();
  }, [keyboardScrollRoom]);

  // Remarks suggestion list grows/shrinks while typing — re-scroll with new clearance.
  useEffect(() => {
    if (!keyboardOpenRef.current || lastKeyboardHeightRef.current <= 0) return;
    scrollAfterRoomRef.current = true;
    setKeyboardScrollRoom(keyboardScrollRoomFor(lastKeyboardHeightRef.current));
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        scrollFocusedIntoViewRef.current();
      });
    });
  }, [focusBelowInputExtra, keyboardScrollRoomFor]);

  const focusBelowInputApi = useMemo<FocusBelowInputScrollApi>(
    () => ({ setFocusBelowInputExtra }),
    [setFocusBelowInputExtra],
  );

  const scrollEnabled = scrollEnabledProp !== false && !focusScrollLocked;

  return (
    <FocusScrollLockContext.Provider value={focusLockApi}>
      <FocusBelowInputScrollContext.Provider value={focusBelowInputApi}>
      <KeyboardAwareScrollView
        ref={scrollRef}
        enableOnAndroid={enableOnAndroid}
        enableAutomaticScroll={enableAutomaticScroll}
        enableResetScrollToCoords={enableResetScrollToCoords}
        keyboardShouldPersistTaps={keyboardShouldPersistTaps}
        showsVerticalScrollIndicator={showsVerticalScrollIndicator}
        bounces={bounces}
        extraScrollHeight={extraScrollHeight}
        extraHeight={extraHeight}
        keyboardOpeningTime={keyboardOpeningTime}
        scrollEnabled={scrollEnabled}
        {...rest}
        contentContainerStyle={resolvedContentStyle}
        removeClippedSubviews={false}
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
      </FocusBelowInputScrollContext.Provider>
    </FocusScrollLockContext.Provider>
  );
}
