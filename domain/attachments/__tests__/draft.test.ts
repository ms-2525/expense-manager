import {
  activeDraftItems,
  attachmentDraftFingerprint,
  nextVisibleAttachmentDraft,
  renameDraftAttachment,
  validateDraftAdd,
  type AttachmentDraftItem,
} from '../draft';

function item(
  partial: Partial<AttachmentDraftItem> & Pick<AttachmentDraftItem, 'id'>,
): AttachmentDraftItem {
  return {
    originalFilename: 'a.jpg',
    contentType: 'image/jpeg',
    byteSize: 100,
    localUri: 'file:///x',
    origin: 'new',
    pendingRemove: false,
    ...partial,
  };
}

describe('attachment draft helpers', () => {
  it('excludes pendingRemove from active items and caps', () => {
    const draft = [
      item({ id: '1', byteSize: 10 }),
      item({ id: '2', byteSize: 10, pendingRemove: true }),
    ];
    expect(activeDraftItems(draft)).toHaveLength(1);
    expect(validateDraftAdd(draft, { byteSize: 10 })).toBeNull();
  });

  it('fingerprint changes when remove is pending', () => {
    const a = [item({ id: '1' })];
    const b = [item({ id: '1', pendingRemove: true })];
    expect(attachmentDraftFingerprint(a)).not.toBe(
      attachmentDraftFingerprint(b),
    );
  });

  it('fingerprint changes when the filename is renamed', () => {
    const a = [item({ id: '1', originalFilename: 'a.jpg' })];
    const b = renameDraftAttachment(a, '1', 'hotel.jpg');
    expect(b[0]?.originalFilename).toBe('hotel.jpg');
    expect(attachmentDraftFingerprint(a)).not.toBe(
      attachmentDraftFingerprint(b),
    );
  });

  it('keeps the open viewer on the live draft item', () => {
    const draft = [
      item({ id: '1', originalFilename: 'a.jpg' }),
      item({ id: '2', pendingRemove: true }),
    ];
    expect(nextVisibleAttachmentDraft(draft, '1')?.originalFilename).toBe(
      'a.jpg',
    );
    expect(nextVisibleAttachmentDraft(draft, '2')).toBeNull();
    expect(nextVisibleAttachmentDraft(draft, undefined)).toBeNull();
  });
});
