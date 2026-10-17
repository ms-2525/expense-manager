/**
 * Camera / Gallery / Files chooser — ActionOptionSheet (SelectField chrome).
 */

import type { AttachSource } from '@/ui/attachments/prepareAttachment';
import {
  ActionOptionSheet,
  type ActionOption,
} from '@/ui/components/ActionOptionSheet';
import { useHideOverlayForSystemScreen } from '@/ui/motion/useHideOverlayForSystemScreen';

type AttachSourceSheetProps = {
  visible: boolean;
  onDismiss: () => void;
  onSelect: (source: AttachSource) => void | Promise<void>;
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
  const { away, runAway } = useHideOverlayForSystemScreen();

  if (away) return null;

  return (
    <ActionOptionSheet
      visible={visible}
      title="Attach"
      options={OPTIONS}
      onDismiss={onDismiss}
      onSelect={(key) => {
        void runAway(async () => {
          await onSelect(key);
        });
      }}
    />
  );
}
