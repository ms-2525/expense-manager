/**
 * Sticky-note ring for account notes entry (ticket 19).
 * HeaderIconButton chrome; MaterialCommunityIcons note-outline / note
 * (Ionicons has no sticky-note pair).
 */

import { MaterialCommunityIcons } from '@expo/vector-icons';

import {
  accountNotesIconName,
  type AccountNotesIconName,
} from '@/domain/accountNotes';
import { HeaderIconButton } from '@/ui/components/AppHeader';
import { colors, iconSize } from '@/ui/theme/tokens';

type AccountNotesIconButtonProps = {
  hasNotes: boolean;
  onPress: () => void;
  accessibilityLabel?: string;
  disabled?: boolean;
};

export function AccountNotesIconButton({
  hasNotes,
  onPress,
  accessibilityLabel = hasNotes ? 'Account notes' : 'Add account notes',
  disabled = false,
}: AccountNotesIconButtonProps) {
  const icon: AccountNotesIconName = accountNotesIconName(hasNotes);

  return (
    <HeaderIconButton
      iconElement={
        <MaterialCommunityIcons
          name={icon}
          size={iconSize.header}
          color={colors.textPrimary}
        />
      }
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      disabled={disabled}
    />
  );
}
