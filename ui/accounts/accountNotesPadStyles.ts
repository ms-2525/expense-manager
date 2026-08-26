/**
 * Shared notepad + attachment-dock chrome for account notes read/edit (ticket 19 · prototype B).
 */

import { StyleSheet } from 'react-native';

import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

export const accountNotesPadStyles = StyleSheet.create({
  notepad: {
    flexGrow: 1,
    flexShrink: 1,
    minHeight: 320,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.notesPadCanvas,
    padding: space[12],
  },
  notepadInput: {
    fontFamily: fonts.regular,
    fontSize: fontSize.body,
    lineHeight: fontSize.body + 8,
    color: colors.textPrimary,
  },
  dock: {
    marginTop: space[12],
    flexShrink: 0,
    padding: space[10],
    borderRadius: radii.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.primaryGlow,
    backgroundColor: colors.primaryA08,
  },
});
