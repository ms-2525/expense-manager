import { Buffer } from 'buffer';
import JSZip from 'jszip';

import { attachmentsZipPartialWriteMessage } from '../attachmentsZipRestoreCopy';
import { missingMatchedZipFiles } from '../zipEntries';

describe('missingMatchedZipFiles', () => {
  it('lists matched members that are not in the zip before any write', async () => {
    const zip = new JSZip();
    zip.file('manifest.json', '{}');
    zip.file('files/att-1', 'ok');
    const missing = missingMatchedZipFiles(
      zip,
      [
        {
          zipAttachmentId: 'att-1',
          relativePath: 'files/att-1',
        },
        {
          zipAttachmentId: 'att-2',
          relativePath: 'files/att-2',
        },
      ],
      'manifest.json',
    );
    expect(missing).toEqual(['att-2']);
  });
});

describe('attachmentsZipPartialWriteMessage', () => {
  it('does not look like a clean restore when nothing landed', () => {
    expect(attachmentsZipPartialWriteMessage(0, 3)).toMatch(/No files were written/i);
    expect(attachmentsZipPartialWriteMessage(0, 3)).not.toMatch(/restored/i);
  });

  it('says how many files landed when a later write fails', () => {
    const copy = attachmentsZipPartialWriteMessage(2, 3);
    expect(copy).toContain('2');
    expect(copy).toContain('3');
    expect(copy).toMatch(/not a complete restore/i);
  });
});

describe('zip with a missing member is not a success plan', () => {
  it('keeps JSZip load working so import can preflight', async () => {
    const zip = new JSZip();
    zip.file('manifest.json', JSON.stringify({ formatVersion: 1 }));
    const raw = await zip.generateAsync({ type: 'nodebuffer' });
    const loaded = await JSZip.loadAsync(Buffer.from(raw));
    expect(
      missingMatchedZipFiles(
        loaded,
        [{ zipAttachmentId: 'gone', relativePath: 'files/gone' }],
        'manifest.json',
      ),
    ).toEqual(['gone']);
  });
});
