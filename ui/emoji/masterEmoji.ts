/**
 * App-wide master/account emoji icons — UI re-exports of domain normalize +
 * default picker presets. Live MRU order: storage/prefs + useMasterEmojiPicker.
 */

export {
  LEGACY_IONICON_TO_EMOJI,
  MASTER_EMOJI_PICKER_CAP,
  MASTER_EMOJI_PICKER_DEFAULTS,
  normalizeMasterEmoji,
  resolveMasterEmoji,
  type MasterPickerEmoji,
} from '@/domain/masters';
