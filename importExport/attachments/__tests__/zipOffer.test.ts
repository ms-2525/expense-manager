import {
  shouldOfferCreateAttachmentsZip,
  shouldOfferRestoreAttachmentsZip,
} from '../zipOffer';

describe('shouldOfferCreateAttachmentsZip', () => {
  it('offers only when at least one file is present on disk', () => {
    expect(shouldOfferCreateAttachmentsZip(0)).toBe(false);
    expect(shouldOfferCreateAttachmentsZip(1)).toBe(true);
    expect(shouldOfferCreateAttachmentsZip(4)).toBe(true);
  });
});

describe('shouldOfferRestoreAttachmentsZip', () => {
  it('offers only when the backup has attachment records', () => {
    expect(shouldOfferRestoreAttachmentsZip(0)).toBe(false);
    expect(shouldOfferRestoreAttachmentsZip(1)).toBe(true);
    expect(shouldOfferRestoreAttachmentsZip(3)).toBe(true);
  });
});
