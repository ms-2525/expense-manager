/**
 * Camera / Gallery / Files chooser — same sheet padding/title chrome as SelectField.
 */

import { Text } from 'react-native';

import type { AttachSource } from '@/ui/attachments/prepareAttachment';
import { AppPressable } from '@/ui/components/AppPressable';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { selectSheetStyles } from '@/ui/components/selectSheetStyles';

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
    <CenteredOverlay
      visible={visible}
      onDismiss={onDismiss}
      bodyStyle={selectSheetStyles.sheet}
    >
      <Text style={selectSheetStyles.sheetTitle}>Attach</Text>
      {OPTIONS.map((opt) => (
        <AppPressable
          key={opt.source}
          accessibilityRole="button"
          accessibilityLabel={opt.label}
          onPress={() => {
            onDismiss();
            onSelect(opt.source);
          }}
          style={selectSheetStyles.sheetRow}
        >
          <Text style={selectSheetStyles.sheetRowLabel}>{opt.label}</Text>
        </AppPressable>
      ))}
    </CenteredOverlay>
  );
}
