/**
 * Horizontal attachment strip for form / detail (A02 form uses X remove).
 */

import { Ionicons } from '@expo/vector-icons';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  attachmentIsMissing,
  MISSING_FILE_LIST_LABEL,
  previewKindFrom,
  type AttachmentDraftItem,
} from '@/domain/attachments';
import { AppPressable } from '@/ui/components/AppPressable';
import { colors, fonts, fontSize, iconSize, radii, space } from '@/ui/theme/tokens';

type AttachmentStripProps = {
  items: readonly AttachmentDraftItem[];
  /** Show remove X (Add/Edit only). */
  removable?: boolean;
  onRemove?: (id: string) => void;
  onPressItem?: (item: AttachmentDraftItem) => void;
  disabled?: boolean;
};

export function AttachmentStrip({
  items,
  removable = false,
  onRemove,
  onPressItem,
  disabled = false,
}: AttachmentStripProps) {
  const visible = items.filter((item) => !item.pendingRemove);
  if (visible.length === 0) return null;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {visible.map((item) => {
        const kind = previewKindFrom(item.contentType, item.originalFilename);
        const missing = attachmentIsMissing(item.bytesPresent);
        return (
          <View key={item.id} style={styles.chipWrap}>
            <AppPressable
              accessibilityRole="button"
              accessibilityLabel={
                missing
                  ? `${item.originalFilename}, ${MISSING_FILE_LIST_LABEL}`
                  : item.originalFilename
              }
              disabled={disabled || !onPressItem}
              onPress={() => onPressItem?.(item)}
              style={[styles.chip, missing && styles.chipMissing]}
            >
              {kind === 'image' && !missing ? (
                <Image
                  source={{ uri: item.localUri }}
                  style={styles.thumb}
                  resizeMode="cover"
                />
              ) : (
                <View style={styles.iconPane}>
                  <Ionicons
                    name={
                      kind === 'pdf'
                        ? 'document-text-outline'
                        : 'document-outline'
                    }
                    size={iconSize.empty}
                    color={missing ? colors.btnWarningLabel : colors.textSoft}
                  />
                  <Text
                    style={[styles.fileName, missing && styles.fileNameMissing]}
                    numberOfLines={2}
                  >
                    {item.originalFilename}
                  </Text>
                </View>
              )}
              {missing ? (
                <View style={styles.missingBadge} pointerEvents="none">
                  <Ionicons
                    name="alert-circle"
                    size={14}
                    color={colors.btnWarningLabel}
                  />
                </View>
              ) : null}
            </AppPressable>
            {removable ? (
              <AppPressable
                accessibilityRole="button"
                accessibilityLabel={`Remove ${item.originalFilename}`}
                disabled={disabled}
                onPress={() => onRemove?.(item.id)}
                style={styles.removeBtn}
                hitSlop={8}
              >
                <Ionicons name="close" size={iconSize.close} color={colors.textPrimary} />
              </AppPressable>
            ) : null}
          </View>
        );
      })}
    </ScrollView>
  );
}

const THUMB = 72;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: space[10],
    paddingVertical: space[4],
  },
  chipWrap: {
    position: 'relative',
  },
  chip: {
    width: THUMB,
    height: THUMB,
    borderRadius: radii.sm,
    borderWidth: 1.5,
    borderColor: colors.fieldBorder,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  chipMissing: {
    borderColor: colors.btnWarningBorder,
    backgroundColor: colors.btnWarningBg,
    opacity: 0.88,
  },
  missingBadge: {
    position: 'absolute',
    top: 3,
    left: 3,
  },
  fileNameMissing: {
    color: colors.btnWarningLabel,
  },
  thumb: {
    width: '100%',
    height: '100%',
  },
  iconPane: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space[4],
    gap: space[4],
  },
  fileName: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    textAlign: 'center',
  },
  removeBtn: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.moneyNegative,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.background,
  },
});
