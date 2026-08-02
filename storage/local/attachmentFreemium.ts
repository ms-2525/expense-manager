/**
 * Freemium plan tier for attachment add/remove (ticket 12 owns real paywall).
 * Stub: always subscribed so form attach works until ticket 12 ships.
 */

import type { PlanTier } from '@/domain/attachments';

import type { AppDatabase } from './db';

export async function getAttachmentMutatePlanTier(
  _db: AppDatabase,
  _userId: string,
): Promise<PlanTier> {
  return 'subscribed';
}
