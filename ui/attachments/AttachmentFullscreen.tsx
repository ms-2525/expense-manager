/**
 * Shared attachment fullscreen (form / detail / All attachments).
 * Image pinch+pan via @likashefqet/react-native-image-zoom (Reanimated + GH).
 * Photos: top-bar Open icon + floating − 100% + (tap % to reset). Pinch still works.
 * PDF/other: Preview not available + Open/Share. Missing: text hint only.
 *
 * Motion: global `screenFadeMotion` via useOverlayMount (same as full-screen tools).
 * Modal animationType="none"; portals to OverlayHost (Fabric-safe).
 */

import { Ionicons } from '@expo/vector-icons';
import { Zoomable, type ZoomableRef } from '@likashefqet/react-native-image-zoom';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Image,
  Modal,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useEffect, useRef, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedReaction,
  useSharedValue,
} from 'react-native-reanimated';

import {
  IMAGE_ZOOM_MAX_SCALE,
  IMAGE_ZOOM_MIN_SCALE,
  MISSING_FILE_HINT,
  filePresence,
  fullscreenChrome,
  imageZoomCommand,
  imageZoomPercentLabel,
  previewKindFrom,
  type AttachmentViewerContext,
  type PlanTier,
} from '@/domain/attachments';
import { openAttachmentWithSystemApp } from '@/ui/attachments/openAttachment';
import { shareAttachmentFile } from '@/ui/attachments/shareAttachment';
import type { AttachmentRenameTarget } from '@/ui/attachments/useAttachmentRename';
import { AppPressable } from '@/ui/components/AppPressable';
import { Button } from '@/ui/components/Button';
import {
  screenFadeMotion,
  useHideOverlayForSystemScreen,
  useOverlayMount,
} from '@/ui/motion';
import { OverlayPortal } from '@/ui/overlay/OverlayHost';
import {
  colors,
  fonts,
  fontSize,
  iconSize,
  radii,
  space,
} from '@/ui/theme/tokens';

export type AttachmentViewerModel = {
  id: string;
  originalFilename: string;
  contentType: string | null;
  localUri: string;
  /** When false, treat as missing even if URI is set. */
  bytesPresent: boolean;
};

type AttachmentFullscreenProps = {
  visible: boolean;
  item: AttachmentViewerModel | null;
  context: AttachmentViewerContext;
  planTier: PlanTier;
  onClose: () => void;
  /** Form only — same effect as strip X. */
  onDelete?: (id: string) => void;
  /** Form / All attachments — parent opens the rename overlay. */
  onRename?: (target: AttachmentRenameTarget) => void;
  onError?: (message: string) => void;
};

export function applyPhotoZoom(
  handle: ZoomableRef | null,
  direction: 'in' | 'out',
): void {
  if (!handle) return;
  const info = handle.getInfo();
  if (!info.container.width || !info.container.height) return;
  const command = imageZoomCommand(info.transformations.scale, direction);
  if (command.type === 'noop') return;
  if (command.type === 'reset') {
    handle.reset();
    return;
  }
  handle.zoom({
    scale: command.scale,
    x: info.container.center.x,
    y: info.container.center.y,
  });
}

export function AttachmentFullscreen({
  visible,
  item,
  context,
  planTier,
  onClose,
  onDelete,
  onRename,
  onError,
}: AttachmentFullscreenProps) {
  const insets = useSafeAreaInsets();
  const { away, busy, runAway } = useHideOverlayForSystemScreen();
  const [zoomPercent, setZoomPercent] = useState(100);
  const zoomRef = useRef<ZoomableRef>(null);
  const scaleSv = useSharedValue(IMAGE_ZOOM_MIN_SCALE);
  /** Keep last item through exit so fade can paint after parent clears `item`. */
  const retainedItemRef = useRef<AttachmentViewerModel | null>(item);
  if (item != null) {
    retainedItemRef.current = item;
  }
  const displayItem = retainedItemRef.current;

  const { mounted, showContent } = useOverlayMount(visible);
  const fadeMotion = screenFadeMotion();

  useAnimatedReaction(
    () => Math.round(scaleSv.value * 100),
    (pct, prev) => {
      if (pct !== prev) {
        runOnJS(setZoomPercent)(pct);
      }
    },
  );

  useEffect(() => {
    zoomRef.current?.reset();
    scaleSv.value = IMAGE_ZOOM_MIN_SCALE;
    setZoomPercent(100);
  }, [item?.id, scaleSv]);

  function leaveForSystemScreen(action: () => Promise<void>) {
    void runAway(async () => {
      try {
        await action();
      } catch (e) {
        onError?.(e instanceof Error ? e.message : 'Something went wrong.');
      }
    });
  }

  if (away || !mounted || !displayItem) {
    return null;
  }

  const presence = filePresence(displayItem.bytesPresent);
  const chrome = fullscreenChrome({ presence, context, planTier });
  const kind = previewKindFrom(
    displayItem.contentType,
    displayItem.originalFilename,
  );

  return (
    <OverlayPortal>
      <Modal
        visible
        transparent
        animationType="none"
        statusBarTranslucent
        presentationStyle="fullScreen"
        onRequestClose={onClose}
      >
        {/*
          RN Modal opens a separate native window — GH Pressable (close /
          pinch-zoom) needs its own root inside Modal or taps feel dead.
        */}
        <GestureHandlerRootView style={styles.ghRoot}>
        {showContent ? (
          <Animated.View
            collapsable={false}
            entering={fadeMotion.entering}
            exiting={fadeMotion.exiting}
            style={[
              styles.root,
              { paddingTop: insets.top, paddingBottom: insets.bottom },
            ]}
          >
            <View style={styles.topBar}>
              <AppPressable
                accessibilityRole="button"
                accessibilityLabel="Close"
                onPress={onClose}
                style={styles.iconBtn}
                hitSlop={8}
              >
                <Ionicons
                  name="close"
                  size={iconSize.header}
                  color={colors.textPrimary}
                />
              </AppPressable>
              <Text style={styles.title} numberOfLines={1}>
                {displayItem.originalFilename}
              </Text>
              <View style={styles.topActions}>
                {chrome.showOpen ? (
                  <AppPressable
                    accessibilityRole="button"
                    accessibilityLabel="Open in system app"
                    disabled={busy}
                    onPress={() =>
                      leaveForSystemScreen(() =>
                        openAttachmentWithSystemApp(displayItem),
                      )
                    }
                    style={styles.iconBtn}
                    hitSlop={8}
                  >
                    <Ionicons
                      name="open-outline"
                      size={iconSize.header}
                      color={colors.textPrimary}
                    />
                  </AppPressable>
                ) : null}
                {chrome.showRename && onRename ? (
                  <AppPressable
                    accessibilityRole="button"
                    accessibilityLabel="Rename file"
                    disabled={busy}
                    onPress={() =>
                      onRename({
                        id: displayItem.id,
                        originalFilename: displayItem.originalFilename,
                      })
                    }
                    style={styles.iconBtn}
                    hitSlop={8}
                  >
                    <Ionicons
                      name="create-outline"
                      size={iconSize.header}
                      color={colors.textPrimary}
                    />
                  </AppPressable>
                ) : null}
                {chrome.showShare ? (
                  <AppPressable
                    accessibilityRole="button"
                    accessibilityLabel="Share"
                    disabled={busy}
                    onPress={() =>
                      leaveForSystemScreen(() =>
                        shareAttachmentFile(displayItem),
                      )
                    }
                    style={styles.iconBtn}
                    hitSlop={8}
                  >
                    <Ionicons
                      name="share-outline"
                      size={iconSize.header}
                      color={colors.textPrimary}
                    />
                  </AppPressable>
                ) : null}
                {chrome.showDelete ? (
                  <AppPressable
                    accessibilityRole="button"
                    accessibilityLabel="Delete attachment"
                    disabled={busy}
                    onPress={() => {
                      onDelete?.(displayItem.id);
                      onClose();
                    }}
                    style={styles.iconBtn}
                    hitSlop={8}
                  >
                    <Ionicons
                      name="trash-outline"
                      size={iconSize.header}
                      color={colors.moneyNegative}
                    />
                  </AppPressable>
                ) : null}
              </View>
            </View>

            <View style={styles.body}>
              {chrome.showMissingHint ? (
                <View style={styles.missingBox}>
                  <Ionicons
                    name="document-attach-outline"
                    size={iconSize.mediaHero}
                    color={colors.textMuted}
                  />
                  <Text style={styles.missingTitle}>File not found</Text>
                  <Text style={styles.missingHint}>{MISSING_FILE_HINT}</Text>
                </View>
              ) : kind === 'image' ? (
                <>
                  <Zoomable
                    ref={zoomRef}
                    scale={scaleSv}
                    minScale={IMAGE_ZOOM_MIN_SCALE}
                    maxScale={IMAGE_ZOOM_MAX_SCALE}
                    isDoubleTapEnabled
                    isPinchEnabled
                    isPanEnabled
                    style={styles.zoom}
                  >
                    <Image
                      source={{ uri: displayItem.localUri }}
                      style={styles.image}
                      resizeMode="contain"
                    />
                  </Zoomable>
                  <View style={styles.zoomBar} pointerEvents="box-none">
                    <View style={styles.zoomControls}>
                      <AppPressable
                        accessibilityRole="button"
                        accessibilityLabel="Zoom out"
                        onPress={() => applyPhotoZoom(zoomRef.current, 'out')}
                        style={styles.iconBtn}
                        hitSlop={8}
                      >
                        <Ionicons
                          name="remove"
                          size={iconSize.header}
                          color={colors.textPrimary}
                        />
                      </AppPressable>
                      <AppPressable
                        accessibilityRole="button"
                        accessibilityLabel="Reset zoom to 100%"
                        onPress={() => zoomRef.current?.reset()}
                        style={styles.zoomPercentBtn}
                        hitSlop={8}
                      >
                        <Text style={styles.zoomPercent}>
                          {imageZoomPercentLabel(zoomPercent / 100)}
                        </Text>
                      </AppPressable>
                      <AppPressable
                        accessibilityRole="button"
                        accessibilityLabel="Zoom in"
                        onPress={() => applyPhotoZoom(zoomRef.current, 'in')}
                        style={styles.iconBtn}
                        hitSlop={8}
                      >
                        <Ionicons
                          name="add"
                          size={iconSize.header}
                          color={colors.textPrimary}
                        />
                      </AppPressable>
                    </View>
                  </View>
                </>
              ) : (
                <View style={styles.otherBox}>
                  <Ionicons
                    name={
                      kind === 'pdf'
                        ? 'document-text-outline'
                        : 'document-outline'
                    }
                    size={iconSize.mediaHeroLg}
                    color={colors.textSoft}
                  />
                  <Text style={styles.otherTitle}>Preview not available</Text>
                  <Text style={styles.otherName}>
                    {displayItem.originalFilename}
                  </Text>
                  {chrome.showOpen ? (
                    <Button
                      label="Open in system app"
                      accessibilityLabel="Open in system app"
                      disabled={busy}
                      loading={busy}
                      onPress={() =>
                        leaveForSystemScreen(() =>
                          openAttachmentWithSystemApp(displayItem),
                        )
                      }
                      style={styles.openBtn}
                    />
                  ) : null}
                </View>
              )}
            </View>
          </Animated.View>
        ) : null}
        </GestureHandlerRootView>
      </Modal>
    </OverlayPortal>
  );
}

const styles = StyleSheet.create({
  ghRoot: {
    flex: 1,
  },
  root: {
    flex: 1,
    backgroundColor: colors.shadow,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    paddingHorizontal: space[12],
    paddingVertical: space[8],
  },
  title: {
    flex: 1,
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
    color: colors.textPrimary,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[4],
  },
  iconBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
  },
  zoom: {
    flex: 1,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  zoomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: space[16],
    alignItems: 'center',
  },
  zoomControls: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceVeil72,
    borderRadius: radii.pill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.strokeStrong,
    paddingHorizontal: space[4],
  },
  zoomPercentBtn: {
    minWidth: 52,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space[8],
  },
  zoomPercent: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
    color: colors.textPrimary,
  },
  otherBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space[24],
    gap: space[10],
  },
  otherTitle: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.title,
    color: colors.textPrimary,
  },
  otherName: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    textAlign: 'center',
  },
  openBtn: {
    marginTop: space[12],
    alignSelf: 'stretch',
  },
  missingBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space[24],
    gap: space[10],
  },
  missingTitle: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.title,
    color: colors.textPrimary,
  },
  missingHint: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 20,
  },
});
