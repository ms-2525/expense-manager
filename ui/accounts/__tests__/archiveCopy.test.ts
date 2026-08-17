import {
  ARCHIVE_ACCOUNT_CONFIRM,
  ARCHIVED_ACCOUNT_VIEW_ONLY_HINT,
  UNARCHIVE_ACCOUNT_CONFIRM,
} from '../archiveCopy';

describe('archive confirm copy', () => {
  it('archive mentions history, pickers, and pause', () => {
    expect(ARCHIVE_ACCOUNT_CONFIRM.title).toMatch(/archive/i);
    expect(ARCHIVE_ACCOUNT_CONFIRM.message).toMatch(/history/i);
    expect(ARCHIVE_ACCOUNT_CONFIRM.message).toMatch(/pause/i);
  });

  it('unarchive leaves templates paused', () => {
    expect(UNARCHIVE_ACCOUNT_CONFIRM.message).toMatch(/stay paused/i);
  });

  it('view-only hint does not tell the user to tap Edit', () => {
    expect(ARCHIVED_ACCOUNT_VIEW_ONLY_HINT.toLowerCase()).not.toContain(
      'tap edit',
    );
  });
});
