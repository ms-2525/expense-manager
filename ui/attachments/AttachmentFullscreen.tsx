/**
 * Shared attachment fullscreen (form / detail / All attachments).
 * Image pinch+pan via @likashefqet/react-native-image-zoom (Reanimated + GH).
 * PDF/other: Preview not available + Open/Share. Missing: text hint only.
 *
 * Motion: global `screenFadeMotion` via useOverlayMount (same as full-screen tools).
 * Modal animationType="none"; portals to OverlayHost (Fabric-safe).
 */

import { Ionicons } from '@expo/vector-icons';
import { Zoomable } from '@likashefqet/react-native-image-zoom';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ActivityIndicator,
  Image,
  Modal,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRef, useState } from 'react';
import Animated from 'react-native-reanimated';

import {
  MISSING_FILE_HINT,
  filePresence,
  fullscreenChrome,
  previewKindFrom,
  type AttachmentViewerContext,
  type PlanTier,
} from '@/domain/attachments';
import { openAttachmentWithSystemApp } from '@/ui/attachments/openAttachment';
import { shareAttachmentFile } from '@/ui/attachments/shareAttachment';
import type { AttachmentRenameTarget } from '@/ui/attachments/useAttachmentRename';
import { AppPressable } from '@/ui/components/AppPressable';
import { screenFadeMotion, useOverlayMount } from '@/ui/motion';
import { OverlayPortal } from '@/ui/overlay/OverlayHost';
import {
  colors,
  fonts,
  fontSize,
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
  const [busy, setBusy] = useState(false);
  /** Keep last item through exit so fade can paint after parent clears `item`. */
  const retainedItemRef = useRef<AttachmentViewerModel | null>(item);
  if (item != null) {
    retainedItemRef.current = item;
  }
  const displayItem = retainedItemRef.current;

  const { mounted, showContent } = useOverlayMount(visible);
  const fadeMotion = screenFadeMotion();

  if (!mounted || !displayItem) {
    return null;
  }

  const presence = filePresence(displayItem.bytesPresent);
  const chrome = fullscreenChrome({ presence, context, planTier });
  const kind = previewKindFrom(
    displayItem.contentType,
    displayItem.originalFilename,
  );

  async function run(action: () => Promise<void>) {
    setBusy(true);
    try {
      await action();
    } catch (e) {
      onError?.(e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  }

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
                <Ionicons name="close" size={24} color={colors.textPrimary} />
              </AppPressable>
              <Text style={styles.title} numberOfLines={1}>
                {displayItem.originalFilename}
              </Text>
              <View style={styles.topActions}>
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
                      size={22}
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
                      void run(() => shareAttachmentFile(displayItem))
                    }
                    style={styles.iconBtn}
                    hitSlop={8}
                  >
                    <Ionicons
                      name="share-outline"
                      size={22}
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
                      size={22}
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
                    size={40}
                    color={colors.textMuted}
                  />
                  <Text style={styles.missingTitle}>File not found</Text>
                  <Text style={styles.missingHint}>{MISSING_FILE_HINT}</Text>
                </View>
              ) : kind === 'image' ? (
                <Zoomable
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
              ) : (
                <View style={styles.otherBox}>
                  <Ionicons
                    name={
                      kind === 'pdf'
                        ? 'document-text-outline'
                        : 'document-outline'
                    }
                    size={48}
                    color={colors.textSoft}
                  />
                  <Text style={styles.otherTitle}>Preview not available</Text>
                  <Text style={styles.otherName}>
                    {displayItem.originalFilename}
                  </Text>
                  {chrome.showOpen ? (
                    <AppPressable
                      accessibilityRole="button"
                      accessibilityLabel="Open in system app"
                      disabled={busy}
                      onPress={() =>
                        void run(() =>
                          openAttachmentWithSystemApp(displayItem),
                        )
                      }
                      style={styles.openBtn}
                    >
                      {busy ? (
                        <ActivityIndicator color={colors.primaryInk} />
                      ) : (
                        <Text style={styles.openLabel}>Open in system app</Text>
                      )}
                    </AppPressable>
                  ) : null}
                </View>
              )}
            </View>
          </Animated.View>
        ) : null}
      </Modal>
    </OverlayPortal>
  );
}

const styles = StyleSheet.create({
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
    minHeight: 44,
    paddingHorizontal: space[16],
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.fieldBorder,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  openLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
    color: colors.primaryInk,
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
