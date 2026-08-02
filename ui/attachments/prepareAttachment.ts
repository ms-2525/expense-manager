/**
 * Pick camera / gallery / files and prepare a draft attachment (compress images).
 */

import * as DocumentPicker from 'expo-document-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'react-native';

import {
  previewKindFrom,
  validateDraftAdd,
  type AttachmentDraftItem,
} from '@/domain/attachments';
import {
  copyUriToAttachmentTemp,
  discardTempAttachment,
  getLocalFileByteSize,
} from '@/storage/local/attachmentFiles';
import { newId } from '@/storage/local/ids';

/** PRD: max edge ~1600–2000px, JPEG quality ~0.7 */
const IMAGE_MAX_EDGE = 1800;
const IMAGE_JPEG_QUALITY = 0.7;

export type AttachSource = 'camera' | 'gallery' | 'files';

export type PrepareAttachmentResult =
  | { ok: true; item: AttachmentDraftItem }
  | { ok: false; message: string; canceled?: boolean };

function getImageSize(uri: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    Image.getSize(
      uri,
      (width, height) => resolve({ width, height }),
      (error) => reject(error ?? new Error('Could not read image size.')),
    );
  });
}

async function compressImageToTemp(
  sourceUri: string,
  attachmentId: string,
  originalFilename: string,
): Promise<{ uri: string; byteSize: number; filename: string }> {
  const { width, height } = await getImageSize(sourceUri);
  const context = ImageManipulator.manipulate(sourceUri);
  const maxEdge = Math.max(width, height);
  if (maxEdge > IMAGE_MAX_EDGE) {
    if (width >= height) {
      context.resize({ width: IMAGE_MAX_EDGE });
    } else {
      context.resize({ height: IMAGE_MAX_EDGE });
    }
  }
  const rendered = await context.renderAsync();
  const saved = await rendered.saveAsync({
    compress: IMAGE_JPEG_QUALITY,
    format: SaveFormat.JPEG,
  });

  const baseName = originalFilename.replace(/\.[^.]+$/, '') || 'photo';
  const filename = `${baseName}.jpg`;
  const copied = await copyUriToAttachmentTemp(saved.uri, attachmentId);
  const byteSize = await getLocalFileByteSize(copied.uri);
  return { uri: copied.uri, byteSize, filename };
}

async function copyNonImageToTemp(
  sourceUri: string,
  attachmentId: string,
): Promise<{ uri: string; byteSize: number }> {
  const copied = await copyUriToAttachmentTemp(sourceUri, attachmentId);
  const byteSize = await getLocalFileByteSize(copied.uri);
  return { uri: copied.uri, byteSize };
}

export async function prepareAttachmentFromSource(
  source: AttachSource,
  draft: readonly AttachmentDraftItem[],
): Promise<PrepareAttachmentResult> {
  try {
    if (source === 'camera' || source === 'gallery') {
      const permission =
        source === 'camera'
          ? await ImagePicker.requestCameraPermissionsAsync()
          : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        return {
          ok: false,
          message:
            source === 'camera'
              ? 'Camera permission is required to attach a photo.'
              : 'Photo library permission is required to attach an image.',
        };
      }

      const picked =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync({
              mediaTypes: ['images'],
              quality: 1,
            })
          : await ImagePicker.launchImageLibraryAsync({
              mediaTypes: ['images'],
              quality: 1,
            });

      if (picked.canceled || !picked.assets[0]) {
        return { ok: false, message: '', canceled: true };
      }

      const asset = picked.assets[0];
      const id = newId();
      const originalName =
        asset.fileName?.trim() || `photo-${id.slice(0, 8)}.jpg`;
      const compressed = await compressImageToTemp(
        asset.uri,
        id,
        originalName,
      );
      const limitError = validateDraftAdd(draft, {
        byteSize: compressed.byteSize,
      });
      if (limitError) {
        await discardTempAttachment(id);
        return { ok: false, message: limitError.message };
      }

      return {
        ok: true,
        item: {
          id,
          originalFilename: compressed.filename,
          contentType: 'image/jpeg',
          byteSize: compressed.byteSize,
          localUri: compressed.uri,
          origin: 'new',
          pendingRemove: false,
        },
      };
    }

    const doc = await DocumentPicker.getDocumentAsync({
      copyToCacheDirectory: true,
      multiple: false,
    });
    if (doc.canceled || !doc.assets?.[0]) {
      return { ok: false, message: '', canceled: true };
    }

    const asset = doc.assets[0];
    const id = newId();
    const filename = asset.name?.trim() || `file-${id.slice(0, 8)}`;
    const contentType = asset.mimeType ?? null;
    const kind = previewKindFrom(contentType, filename);

    if (kind === 'image') {
      const compressed = await compressImageToTemp(asset.uri, id, filename);
      const limitError = validateDraftAdd(draft, {
        byteSize: compressed.byteSize,
      });
      if (limitError) {
        await discardTempAttachment(id);
        return { ok: false, message: limitError.message };
      }
      return {
        ok: true,
        item: {
          id,
          originalFilename: compressed.filename,
          contentType: 'image/jpeg',
          byteSize: compressed.byteSize,
          localUri: compressed.uri,
          origin: 'new',
          pendingRemove: false,
        },
      };
    }

    const copied = await copyNonImageToTemp(asset.uri, id);
    const limitError = validateDraftAdd(draft, { byteSize: copied.byteSize });
    if (limitError) {
      await discardTempAttachment(id);
      return { ok: false, message: limitError.message };
    }

    return {
      ok: true,
      item: {
        id,
        originalFilename: filename,
        contentType,
        byteSize: copied.byteSize,
        localUri: copied.uri,
        origin: 'new',
        pendingRemove: false,
      },
    };
  } catch (e) {
    return {
      ok: false,
      message:
        e instanceof Error ? e.message : 'Could not attach that file.',
    };
  }
}
