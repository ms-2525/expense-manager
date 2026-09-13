/**
 * Resolve the winning mapping fill for one incoming SMS body.
 * The seed host and any future caller use this — match rules stay in
 * `features/smsMappings/domain`.
 */

import type { AppDatabase } from '@/storage/local/dbWrite';

import {
  applyMappingsToBody,
  emptySmsMappingFill,
  type SmsMappingFill,
} from '../domain';
import { listSmsMappings } from '../storage/store';

export { emptySmsMappingFill };

export async function resolveSmsMappingFill(
  db: AppDatabase,
  userId: string,
  smsBody: string | null | undefined,
  options?: { isTransfer?: boolean },
): Promise<SmsMappingFill> {
  if (options?.isTransfer) return emptySmsMappingFill();
  const mappings = await listSmsMappings(db, userId);
  return applyMappingsToBody(mappings, smsBody).fill;
}
