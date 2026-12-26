import JSZip from 'jszip';

import {
  findZipAttachmentFile,
  findZipManifestFile,
  listZipAttachmentMembers,
} from '../zipEntries';

describe('findZipManifestFile', () => {
  it('finds a root manifest.json', async () => {
    const zip = new JSZip();
    zip.file('manifest.json', '{"ok":true}');
    zip.file('files/att-1', 'bytes');
    const loc = findZipManifestFile(zip);
    expect(loc?.path).toBe('manifest.json');
    expect(await loc?.file.async('string')).toBe('{"ok":true}');
  });

  it('finds a wrapping-folder manifest.json', async () => {
    const zip = new JSZip();
    zip.file('backup/manifest.json', '{"ok":true}');
    zip.file('backup/files/att-1', 'bytes');
    const loc = findZipManifestFile(zip);
    expect(loc?.path.replace(/\\/g, '/')).toBe('backup/manifest.json');
  });
});

describe('findZipAttachmentFile', () => {
  it('resolves files/{id} under the wrapping folder of the manifest', () => {
    const zip = new JSZip();
    zip.file('backup/manifest.json', '{}');
    zip.file('backup/files/att-1', 'hello');
    const file = findZipAttachmentFile(
      zip,
      'files/att-1',
      'att-1',
      'backup/manifest.json',
    );
    expect(file).not.toBeNull();
  });

  it('resolves files/{id}.pdf and original names from the manifest path', () => {
    const zip = new JSZip();
    zip.file('manifest.json', '{}');
    zip.file('files/att-1.pdf', 'hello');
    zip.file('files/receipt.jpg', 'pic');
    expect(
      findZipAttachmentFile(zip, 'files/att-1.pdf', 'att-1', 'manifest.json'),
    ).not.toBeNull();
    expect(
      findZipAttachmentFile(zip, 'files/receipt.jpg', 'att-2', 'manifest.json'),
    ).not.toBeNull();
  });

  it('does not fall back to a stem-matching filename with another extension', () => {
    const zip = new JSZip();
    zip.file('manifest.json', '{}');
    zip.file('files/att-1.jpg', 'wrong-file');
    expect(
      findZipAttachmentFile(
        zip,
        'files/missing.bin',
        'att-1',
        'manifest.json',
      ),
    ).toBeNull();
  });

  it('does not follow zip members whose path contains ..', () => {
    const zip = new JSZip();
    zip.file('manifest.json', '{}');
    zip.file('../att-1', 'evil');
    const file = findZipAttachmentFile(
      zip,
      '../att-1',
      'att-1',
      'manifest.json',
    );
    expect(file).toBeNull();
  });
});

describe('listZipAttachmentMembers', () => {
  it('lists files/ members even when the manifest is shorter', () => {
    const zip = new JSZip();
    zip.file('manifest.json', '{}');
    zip.file('files/att-1', 'a');
    zip.file('files/att-2', 'b');
    zip.file('files/desktop.ini', 'junk');
    const members = listZipAttachmentMembers(zip, 'manifest.json');
    expect(members.map((m) => m.attachmentId).sort()).toEqual([
      'att-1',
      'att-2',
      'desktop',
    ]);
  });

  it('lists wrapping-folder files/ members', () => {
    const zip = new JSZip();
    zip.file('photos/manifest.json', '{}');
    zip.file('photos/files/att-1', 'a');
    zip.file('photos/files/att-2', 'b');
    expect(
      listZipAttachmentMembers(zip, 'photos/manifest.json')
        .map((m) => m.attachmentId)
        .sort(),
    ).toEqual(['att-1', 'att-2']);
  });

  it('treats files/{id}.pdf as the attachment id', () => {
    const zip = new JSZip();
    zip.file('manifest.json', '{}');
    zip.file('files/att-1.pdf', 'a');
    expect(listZipAttachmentMembers(zip, 'manifest.json')).toEqual([
      { attachmentId: 'att-1', relativePath: 'files/att-1.pdf' },
    ]);
  });

  it('lists new-layout names with spaces and keeps same-stem extensions', () => {
    const zip = new JSZip();
    zip.file('manifest.json', '{}');
    zip.file('files/My Receipt.jpg', 'a');
    zip.file('files/Receipt.jpg', 'b');
    zip.file('files/Receipt.png', 'c');
    expect(
      listZipAttachmentMembers(zip, 'manifest.json')
        .map((m) => [m.attachmentId, m.relativePath])
        .sort(),
    ).toEqual([
      ['My Receipt.jpg', 'files/My Receipt.jpg'],
      ['Receipt', 'files/Receipt.jpg'],
      ['Receipt', 'files/Receipt.png'],
    ]);
  });
});
