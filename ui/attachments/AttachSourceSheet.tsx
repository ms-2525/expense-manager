/**
 * Camera / Gallery / Files chooser — matches CenteredOverlay sheet chrome.
 */

import { StyleSheet, Text, View } from 'react-native';

import type { AttachSource } from '@/ui/attachments/prepareAttachment';
import { AppPressable } from '@/ui/components/AppPressable';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { FieldLabel } from '@/ui/components/FieldLabel';
import {
  colors,
  fonts,
  fontSize,
  radii,
  space,
} from '@/ui/theme/tokens';

type AttachSourceSheetProps = {
  visible: boolean;
  onDismiss: () => void;
  onSelect: (source: AttachSource) => void;
};

const OPTIONS: { source: AttachSource; label: string }[] = [
  { source: 'camera', label: 'Camera' },
  { source: 'gallery', label: 'Gallery' },
  { source: 'files', label: 'Files' },
];

export function AttachSourceSheet({
  visible,
  onDismiss,
  onSelect,
}: AttachSourceSheetProps) {
  return (
    <CenteredOverlay visible={visible} onDismiss={onDismiss}>
      <View style={styles.body}>
        <FieldLabel label="Attach" />
        <View style={styles.list}>
          {OPTIONS.map((opt) => (
            <AppPressable
              key={opt.source}
              accessibilityRole="button"
              accessibilityLabel={opt.label}
              onPress={() => {
                onDismiss();
                onSelect(opt.source);
              }}
              style={styles.row}
            >
              <Text style={styles.rowLabel}>{opt.label}</Text>
            </AppPressable>
          ))}
        </View>
      </View>
    </CenteredOverlay>
  );
}

const styles = StyleSheet.create({
  body: {
    gap: space[10],
  },
  list: {
    gap: space[8],
  },
  row: {
    minHeight: 48,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.fieldBorder,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space[16],
  },
  rowLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
    color: colors.textPrimary,
  },
});
