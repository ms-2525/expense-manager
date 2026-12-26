/**
 * JSZip path lookup for attachments restore.
 * Phone "Compress folder" zips wrap our files in a parent directory.
 */

import type JSZip from 'jszip';

import {
  normalizeAttachmentMatchId,
  zipMemberAttachmentId,
} from '@/domain/attachments';

export type ZipManifestLocation = {
  file: JSZip.JSZipObject;
  path: string;
};

function normPath(path: string): string {
  return path.replace(/\\/g, '/');
}

/** Root `manifest.json`, else the shortest nested `…/manifest.json`. */
export function findZipManifestFile(zip: JSZip): ZipManifestLocation | null {
  const root = zip.file('manifest.json');
  if (root && !root.dir) return { file: root, path: 'manifest.json' };

  const nested: ZipManifestLocation[] = [];
  zip.forEach((relativePath, file) => {
    if (file.dir) return;
    const path = normPath(relativePath);
    if (/(^|\/)manifest\.json$/.test(path)) {
      nested.push({ file, path: relativePath });
    }
  });
  nested.sort((a, b) => normPath(a.path).length - normPath(b.path).length);
  return nested[0] ?? null;
}

function dirPrefixOfManifest(manifestPath: string): string {
  const path = normPath(manifestPath);
  const slash = path.lastIndexOf('/');
  return slash < 0 ? '' : path.slice(0, slash + 1);
}

/** True when a zip member path could escape the archive folder. */
function zipPathEscapes(path: string): boolean {
  const n = normPath(path);
  if (n.startsWith('/') || n.startsWith('\\')) return true;
  return n.split('/').some((seg) => seg === '..');
}

function pathLookupKey(path: string): string {
  return normPath(path).replace(/^\.\//, '').toLowerCase();
}

function zipFileAt(zip: JSZip, path: string): JSZip.JSZipObject | null {
  if (zipPathEscapes(path)) return null;
  const file = zip.file(path);
  if (file && !file.dir) return file;
  const alt = path.includes('\\')
    ? normPath(path)
    : path.replace(/\//g, '\\');
  if (alt !== path) {
    const other = zip.file(alt);
    if (other && !other.dir) return other;
  }
  const target = pathLookupKey(path);
  let found: JSZip.JSZipObject | null = null;
  zip.forEach((relative, candidate) => {
    if (found || candidate.dir) return;
    if (zipPathEscapes(relative)) return;
    if (pathLookupKey(relative) === target) found = candidate;
  });
  return found;
}

/**
 * Bytes for one manifest row. Tries relativePath, then files/{id},
 * then any zip entry whose basename is the attachment id or `{id}.ext`
 * (wrapping folder; new backups use the original name + extension).
 */
export function findZipAttachmentFile(
  zip: JSZip,
  relativePath: string,
  attachmentId: string,
  manifestPath: string,
): JSZip.JSZipObject | null {
  const prefix = dirPrefixOfManifest(manifestPath);
  const rel = normPath(relativePath).replace(/^\.\//, '');
  const id = normalizeAttachmentMatchId(attachmentId);
  const candidates = [
    `${prefix}${rel}`,
    rel,
    prefix ? `${prefix}files/${id}` : '',
    `files/${id}`,
    id,
  ].filter((p) => p.length > 0);

  for (const path of candidates) {
    const hit = zipFileAt(zip, path);
    if (hit) return hit;
  }

  if (!id) return null;
  let found: JSZip.JSZipObject | null = null;
  zip.forEach((relative, file) => {
    if (found || file.dir) return;
    if (zipPathEscapes(relative)) return;
    // Exact `{id}` basename only: a coincidental stem (e.g. files/{id}.jpg
    // owned by another record) must not bind the wrong bytes.
    if (normalizeAttachmentMatchId(relative).trim() === id) found = file;
  });
  return found;
}

export type ZipAttachmentMember = {
  attachmentId: string;
  /** Lookup path `files/{id}` — wrapping-folder zips still resolve via prefix. */
  relativePath: string;
};

function isDirectFilesChild(path: string, prefix: string): boolean {
  const expected = `${prefix}files/`;
  if (!path.startsWith(expected)) return false;
  const rest = path.slice(expected.length);
  return rest.length > 0 && !rest.includes('/');
}

/**
 * Non-directory members sitting in `files/` (or `{wrap}/files/`).
 * Used so restore can rematch bytes that the manifest omitted.
 */
export function listZipAttachmentMembers(
  zip: JSZip,
  manifestPath: string,
): ZipAttachmentMember[] {
  const prefix = dirPrefixOfManifest(manifestPath);
  const found = new Map<string, ZipAttachmentMember>();
  zip.forEach((relativePath, file) => {
    if (file.dir) return;
    if (zipPathEscapes(relativePath)) return;
    const path = normPath(relativePath);
    if (/(^|\/)manifest\.json$/.test(path)) return;
    const underManifest = isDirectFilesChild(path, prefix);
    const underRootFiles = prefix.length > 0 && isDirectFilesChild(path, '');
    if (!underManifest && !underRootFiles) return;
    const basename = normalizeAttachmentMatchId(path);
    const id = zipMemberAttachmentId(path);
    if (!id) return;
    const key = `files/${basename}`.toLowerCase();
    if (found.has(key)) return;
    found.set(key, {
      attachmentId: id,
      relativePath: `files/${basename}`,
    });
  });
  return [...found.values()];
}

export type MatchedZipFileHint = {
  zipAttachmentId: string;
  relativePath: string;
};

/** Preflight: matched zip members that are not actually in the archive. */
export function missingMatchedZipFiles(
  zip: JSZip,
  matches: readonly MatchedZipFileHint[],
  manifestPath: string,
): string[] {
  const missing: string[] = [];
  for (const match of matches) {
    const file = findZipAttachmentFile(
      zip,
      match.relativePath,
      match.zipAttachmentId,
      manifestPath,
    );
    if (!file) missing.push(match.zipAttachmentId);
  }
  return missing;
}
