import JSZip from 'jszip';

import { findZipAttachmentFile, findZipManifestFile } from '../zipEntries';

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
