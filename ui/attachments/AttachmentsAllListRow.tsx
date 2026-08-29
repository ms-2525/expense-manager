/**
 * One All-attachments list row — filename + ext pill + parent + size.
 */

import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import {
  attachmentIsMissing,
  filenameExtension,
  filenameStem,
  formatAttachmentBytes,
  MISSING_FILE_LIST_LABEL,
  type AttachmentParentKind,
} from '@/domain/attachments';
import { AppPressable } from '@/ui/components/AppPressable';
import { colors, fonts, fontSize, iconSize, radii, space } from '@/ui/theme/tokens';

export type AttachmentsAllListRowItem = {
  originalFilename: string;
  byteSize: number;
  linkedToLabel: string;
  parentKind: AttachmentParentKind;
  parentId: string | null;
  bytesPresent: boolean;
};

export function AttachmentsAllListRow({
  item,
  wrapFullName,
  onOpenFile,
  onOpenParent,
}: {
  item: AttachmentsAllListRowItem;
  wrapFullName: boolean;
  onOpenFile: () => void;
  onOpenParent: () => void;
}) {
  const missing = attachmentIsMissing(item.bytesPresent);
  const ext = filenameExtension(item.originalFilename);
  const stem = filenameStem(item.originalFilename);

  return (
    <View style={[styles.row, missing && styles.rowMissing]}>
      <View
        style={[styles.rowTitleRow, wrapFullName && styles.rowTitleRowWrap]}
      >
        {missing ? (
          <Ionicons
            name="alert-circle"
            size={iconSize.chevron}
            color={colors.btnWarningLabel}
            style={styles.rowWarnIcon}
          />
        ) : null}
        <AppPressable
          accessibilityRole="button"
          accessibilityLabel={
            missing
              ? `${item.originalFilename}, ${MISSING_FILE_LIST_LABEL}`
              : item.originalFilename
          }
          onPress={onOpenFile}
          style={styles.rowTitlePress}
        >
          <View style={styles.nameAndExt}>
            <Text
              style={[styles.rowTitle, missing && styles.rowTitleMissing]}
              numberOfLines={wrapFullName ? undefined : 1}
            >
              {stem}
            </Text>
            {ext ? (
              <Text
                style={[styles.extPill, missing && styles.extPillMissing]}
              >
                {ext.toUpperCase()}
              </Text>
            ) : null}
          </View>
        </AppPressable>
      </View>
      {missing ? (
        <Text style={styles.rowMissingHint}>{MISSING_FILE_LIST_LABEL}</Text>
      ) : null}
      <View style={styles.rowMeta}>
        {item.parentId ? (
          <AppPressable
            accessibilityRole="link"
            accessibilityLabel={`Open ${item.linkedToLabel}`}
            onPress={onOpenParent}
          >
            <Text style={styles.rowLink}>{item.linkedToLabel}</Text>
          </AppPressable>
        ) : (
          <Text style={styles.rowSub}>{item.linkedToLabel}</Text>
        )}
        <Text style={styles.rowSub}>
          {' · '}
          {formatAttachmentBytes(item.byteSize)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 56,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.fieldBorder,
    backgroundColor: colors.surface,
    paddingHorizontal: space[12],
    paddingVertical: space[10],
    justifyContent: 'center',
  },
  rowMissing: {
    borderColor: colors.btnWarningBorder,
    backgroundColor: colors.btnWarningBg,
  },
  rowTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowTitleRowWrap: {
    alignItems: 'flex-start',
  },
  rowWarnIcon: {
    marginRight: space[6],
  },
  rowTitlePress: {
    flex: 1,
    minWidth: 0,
  },
  nameAndExt: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
  },
  rowTitle: {
    flex: 1,
    minWidth: 0,
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
    color: colors.textPrimary,
  },
  extPill: {
    flexShrink: 0,
    fontFamily: fonts.bold,
    fontSize: fontSize.xs,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    color: colors.textMuted,
    backgroundColor: colors.surfaceHighlight,
    paddingHorizontal: space[8],
    paddingVertical: space[4],
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    overflow: 'hidden',
  },
  extPillMissing: {
    color: colors.btnWarningLabel,
    backgroundColor: colors.warningDeepA18,
    borderColor: colors.btnWarningBorder,
  },
  rowTitleMissing: {
    color: colors.textMuted,
  },
  rowMissingHint: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.btnWarningLabel,
    marginTop: 2,
  },
  rowMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    marginTop: 2,
  },
  rowLink: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.primaryInk,
  },
  rowSub: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
});
