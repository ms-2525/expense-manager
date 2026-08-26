/**
 * Camera / Gallery / Files chooser — ActionOptionSheet (SelectField chrome).
 */

import type { AttachSource } from '@/ui/attachments/prepareAttachment';
import {
  ActionOptionSheet,
  type ActionOption,
} from '@/ui/components/ActionOptionSheet';

type AttachSourceSheetProps = {
  visible: boolean;
  onDismiss: () => void;
  onSelect: (source: AttachSource) => void;
};

const OPTIONS: ActionOption<AttachSource>[] = [
  { key: 'camera', label: 'Camera' },
  { key: 'gallery', label: 'Gallery' },
  { key: 'files', label: 'Files' },
];

export function AttachSourceSheet({
  visible,
  onDismiss,
  onSelect,
}: AttachSourceSheetProps) {
  return (
    <ActionOptionSheet
      visible={visible}
      title="Attach"
      options={OPTIONS}
      onDismiss={onDismiss}
      onSelect={onSelect}
    />
  );
}
