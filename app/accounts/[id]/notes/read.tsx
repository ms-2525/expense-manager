/**
 * Account notes read view (ticket 19 · prototype B).
 */

import { useLocalSearchParams } from 'expo-router';

import {
  getAccount,
  getAccountNote,
  listAttachmentsForAccountNote,
  type AppDatabase,
} from '@/storage/local';
import { AccountNotesReadScreen } from '@/ui/accounts/AccountNotesReadScreen';

async function loadAccountNotes(
  db: AppDatabase,
  userId: string,
  accountId: string,
) {
  const account = await getAccount(db, userId, accountId);
  const note = await getAccountNote(db, userId, accountId);
  const rows = note
    ? await listAttachmentsForAccountNote(db, userId, note.id)
    : [];
  return {
    title: account?.name ?? 'Notes',
    body: note?.body ?? null,
    rows,
  };
}

export default function AccountNotesReadRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <AccountNotesReadScreen
      kind="account"
      parentId={id}
      load={loadAccountNotes}
    />
  );
}
