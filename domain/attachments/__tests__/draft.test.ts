import {
  activeDraftItems,
  attachmentDraftFingerprint,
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
});
