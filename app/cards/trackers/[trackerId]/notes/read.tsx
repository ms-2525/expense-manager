/**
 * Bill tracker notes read view — same shared screen as account notes.
 */

import { useLocalSearchParams } from 'expo-router';

import {
  getBillTracker,
  getBillTrackerNote,
  listAttachmentsForBillTrackerNote,
} from '@/features/billTracker';
import type { AppDatabase } from '@/storage/local';
import { AccountNotesReadScreen } from '@/ui/accounts/AccountNotesReadScreen';

async function loadTrackerNotes(
  db: AppDatabase,
  userId: string,
  trackerId: string,
) {
  const tracker = await getBillTracker(db, userId, trackerId);
  const note = await getBillTrackerNote(db, userId, trackerId);
  const rows = note
    ? await listAttachmentsForBillTrackerNote(db, userId, note.id)
    : [];
  return {
    title: tracker?.name ?? 'Notes',
    body: note?.body ?? null,
    rows,
  };
}

export default function BillTrackerNotesReadRoute() {
  const { trackerId } = useLocalSearchParams<{ trackerId: string }>();
  return (
    <AccountNotesReadScreen
      kind="tracker"
      parentId={trackerId}
      load={loadTrackerNotes}
    />
  );
}
