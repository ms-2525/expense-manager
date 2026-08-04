import {
  accountNotesDraftFingerprint,
  accountNotesIconName,
  canSaveAccountNotes,
  hasAccountNotesContent,
} from '../accountNotes';

describe('accountNotes domain', () => {
  describe('hasAccountNotesContent / canSaveAccountNotes', () => {
    it('is empty when body is blank and there are no attachments', () => {
      expect(hasAccountNotesContent('', 0)).toBe(false);
      expect(hasAccountNotesContent('   \n\t  ', 0)).toBe(false);
      expect(canSaveAccountNotes('', 0)).toBe(false);
      expect(canSaveAccountNotes('   ', 0)).toBe(false);
    });

    it('has content when trimmed text is non-empty', () => {
      expect(hasAccountNotesContent('IFSC', 0)).toBe(true);
      expect(hasAccountNotesContent('  IFSC  ', 0)).toBe(true);
      expect(canSaveAccountNotes('IFSC', 0)).toBe(true);
    });

    it('has content when attachments exist even if body is blank', () => {
      expect(hasAccountNotesContent('', 1)).toBe(true);
      expect(hasAccountNotesContent('   ', 2)).toBe(true);
      expect(canSaveAccountNotes('', 1)).toBe(true);
    });
  });

  describe('accountNotesIconName', () => {
    it('uses outline sticky note when empty', () => {
      expect(accountNotesIconName(false)).toBe('note-outline');
    });

    it('uses filled sticky note when notes exist', () => {
      expect(accountNotesIconName(true)).toBe('note');
    });
  });

  describe('accountNotesDraftFingerprint', () => {
    it('changes when body or attachment fingerprint changes', () => {
      const a = accountNotesDraftFingerprint('hello', 'att-a');
      const b = accountNotesDraftFingerprint('hello!', 'att-a');
      const c = accountNotesDraftFingerprint('hello', 'att-b');
      expect(a).not.toBe(b);
      expect(a).not.toBe(c);
      expect(accountNotesDraftFingerprint('hello', 'att-a')).toBe(a);
    });
  });
});
