/**
 * Shared notepad + attachment-dock chrome for account notes read/edit (ticket 19 · prototype B).
 */

import { StyleSheet } from 'react-native';

import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

export const accountNotesPadStyles = StyleSheet.create({
  notepad: {
    flexGrow: 1,
    minHeight: 220,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    backgroundColor: '#071526',
    padding: space[12],
  },
  notepadInput: {
    fontFamily: fonts.regular,
    fontSize: fontSize.base,
    lineHeight: 22,
    color: colors.textPrimary,
  },
  dock: {
    marginTop: space[12],
    padding: space[10],
    borderRadius: radii.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: 'rgba(61,130,255,0.35)',
    backgroundColor: 'rgba(28,108,255,0.1)',
  },
});
