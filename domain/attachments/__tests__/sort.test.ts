import { attachmentAggregates } from '../aggregates';
import { sortAttachments, type SortableAttachment } from '../sort';

const items: SortableAttachment[] = [
  {
    id: '1',
    originalFilename: 'zeta.pdf',
    byteSize: 300,
    transactionDisplayId: 'T-000002',
  },
  {
    id: '2',
    originalFilename: 'alpha.JPG',
    byteSize: 100,
    transactionDisplayId: 'T-000010',
  },
  {
    id: '3',
    originalFilename: 'image',
    byteSize: 200,
    transactionDisplayId: 'T-000001',
  },
  {
    id: '4',
    originalFilename: 'image.exe.jpg',
    byteSize: 50,
    transactionDisplayId: 'T-000005',
  },
];

describe('sortAttachments', () => {
  it('sorts by name A→Z and Z→A', () => {
    expect(sortAttachments(items, 'name_asc').map((i) => i.id)).toEqual([
      '2',
      '3',
      '4',
      '1',
    ]);
    expect(sortAttachments(items, 'name_desc').map((i) => i.id)).toEqual([
      '1',
      '4',
      '3',
      '2',
    ]);
  });

  it('sorts by extension with no-extension last; last-suffix only', () => {
    // jpg (alpha.JPG, image.exe.jpg), pdf, then no-ext (image)
    expect(sortAttachments(items, 'extension_asc').map((i) => i.id)).toEqual([
      '2',
      '4',
      '1',
      '3',
    ]);
    expect(sortAttachments(items, 'extension_desc').map((i) => i.id)).toEqual([
      '1',
      '2',
      '4',
      '3',
    ]);
  });

  it('sorts by size largest/smallest first', () => {
    expect(sortAttachments(items, 'size_desc').map((i) => i.id)).toEqual([
      '1',
      '3',
      '2',
      '4',
    ]);
    expect(sortAttachments(items, 'size_asc').map((i) => i.id)).toEqual([
      '4',
      '2',
      '3',
      '1',
    ]);
  });

  it('sorts by transaction display id', () => {
    expect(sortAttachments(items, 'txn_id_asc').map((i) => i.id)).toEqual([
      '3',
      '1',
      '4',
      '2',
    ]);
    expect(sortAttachments(items, 'txn_id_desc').map((i) => i.id)).toEqual([
      '2',
      '4',
      '1',
      '3',
    ]);
  });
});

describe('attachmentAggregates', () => {
  it('counts all rows; missing bytes contribute 0 to total size', () => {
    expect(
      attachmentAggregates([
        { byteSize: 100, bytesPresent: true },
        { byteSize: 999, bytesPresent: false },
        { byteSize: 50, bytesPresent: true },
      ]),
    ).toEqual({ count: 3, totalBytes: 150 });
  });
});
