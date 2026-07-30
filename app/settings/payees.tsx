/**
 * Settings → Masters → Payees (PRD §12.5 / §12.9).
 */

import { useCallback, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import {
  countTransactionsUsingPayee,
  createPayee,
  deletePayee,
  listPayees,
  openAppDatabase,
  reorderPayees,
  sortPayeesAlphabetically,
  updatePayee,
  type Payee,
} from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { ManageListToolbar } from '@/ui/components/ManageListToolbar';
import {
  ManageOriginChip,
  ManageRowTitle,
  ManageSortableList,
} from '@/ui/components/ManageSortableList';
import { manageListStyles as styles } from '@/ui/components/manageListStyles';
import { MasterEditorModal } from '@/ui/components/MasterEditorModal';
import { Screen } from '@/ui/components/Screen';
import {
  WarningDialog,
  type WarningDetail,
} from '@/ui/components/WarningDialog';
import { useManageSortableList } from '@/ui/hooks/useManageSortableList';
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
import { colors } from '@/ui/theme/tokens';

type EditorState =
  | { mode: 'create' }
  | { mode: 'edit'; row: Payee }
  | null;

const getId = (row: Payee) => row.id;

export default function PayeesScreen() {
  const { userId } = useDataMode();
  const { showNotice, showError, noticeDialog } = useNoticeDialog();
  const [editor, setEditor] = useState<EditorState>(null);
  const [editName, setEditName] = useState('');
  const [pendingDelete, setPendingDelete] = useState<{
    row: Payee;
    txnCount: number;
  } | null>(null);

  const fetchRows = useCallback(
    (db: Parameters<typeof listPayees>[0], uid: string) => listPayees(db, uid),
    [],
  );

  const {
    rows,
    loading,
    busy,
    setBusy,
    error,
    setError,
    load,
    onDragEnd,
    runAz,
  } = useManageSortableList<Payee>({
    userId,
    getId,
    fetchRows,
    reorder: reorderPayees,
    sortAlphabetically: sortPayeesAlphabetically,
    loadErrorFallback: 'Could not load payees.',
  });

  const openCreate = useCallback(() => {
    setEditName('');
    setEditor({ mode: 'create' });
  }, []);

  const openEdit = useCallback((row: Payee) => {
    setEditName(row.name);
    setEditor({ mode: 'edit', row });
  }, []);

  async function saveEditor() {
    if (!userId || !editor) return;
    const name = editName.trim();
    if (!name) {
      showNotice('Name required', 'Enter a payee name.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const db = await openAppDatabase();
      if (editor.mode === 'create') {
        await createPayee(db, userId, { name });
      } else {
        await updatePayee(db, userId, editor.row.id, { name });
      }
      setEditor(null);
      await load();
    } catch (e) {
      showError('Could not save', e);
    } finally {
      setBusy(false);
    }
  }

  async function openDeleteWarning(row: Payee) {
    if (!userId || busy) return;
    setBusy(true);
    try {
      const db = await openAppDatabase();
      const txnCount = await countTransactionsUsingPayee(db, userId, row.id);
      setPendingDelete({ row, txnCount });
    } catch (e) {
      showError('Could not prepare delete', e);
    } finally {
      setBusy(false);
    }
  }

  async function doDelete() {
    if (!userId || !pendingDelete) return;
    setBusy(true);
    try {
      const db = await openAppDatabase();
      await deletePayee(db, userId, pendingDelete.row.id);
      setPendingDelete(null);
      setEditor(null);
      await load();
    } catch (e) {
      showError('Could not delete', e);
    } finally {
      setBusy(false);
    }
  }

  const deleteDetails: WarningDetail[] | undefined = pendingDelete
    ? [
        { label: 'Payee', value: pendingDelete.row.name },
        {
          label: 'Transactions',
          value:
            pendingDelete.txnCount === 0
              ? 'None'
              : `${pendingDelete.txnCount} will clear payee`,
        },
      ]
    : undefined;

  if (loading) {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['left', 'right', 'bottom']} contentStyle={styles.body}>
      <ManageListToolbar
        busy={busy}
        addAccessibilityLabel="Add payee"
        onAz={() => void runAz('asc')}
        onZa={() => void runAz('desc')}
        onAdd={() => {
          if (!busy) openCreate();
        }}
      />
      <Text style={styles.hint}>
        Drag ☰ to reorder. Payee/payer is optional on transactions.
      </Text>
      {error ? <Text style={styles.error}>{error}</Text> : null}

      <ManageSortableList
        data={rows}
        keyExtractor={getId}
        busy={busy}
        onDragEnd={onDragEnd}
        onPressItem={openEdit}
        rowChrome={() => 'custom'}
        empty={
          <Text style={styles.empty}>
            No payees yet. Tap + to add a person or business.
          </Text>
        }
        renderBody={(item) => (
          <>
            <ManageRowTitle title={item.name} />
            <ManageOriginChip label="Global" variant="custom" />
          </>
        )}
      />

      <MasterEditorModal
        visible={editor != null}
        title={editor?.mode === 'edit' ? 'Edit payee' : 'New payee'}
        name={editName}
        onChangeName={setEditName}
        namePlaceholder="e.g. Amazon"
        busy={busy}
        showDelete={editor?.mode === 'edit'}
        onCancel={() => setEditor(null)}
        onSave={() => void saveEditor()}
        onDelete={
          editor?.mode === 'edit'
            ? () => void openDeleteWarning(editor.row)
            : undefined
        }
      />

      <WarningDialog
        visible={pendingDelete != null}
        tone="danger"
        title="Delete this payee?"
        message={
          pendingDelete
            ? pendingDelete.txnCount === 0
              ? `Remove “${pendingDelete.row.name}”?`
              : `Remove “${pendingDelete.row.name}”? Linked transactions will clear this payee.`
            : ''
        }
        details={deleteDetails}
        footnote="This cannot be undone."
        cancelLabel="Keep payee"
        confirmLabel="Delete payee"
        confirmDestructive
        loading={busy}
        onCancel={() => {
          if (!busy) setPendingDelete(null);
        }}
        onConfirm={() => void doDelete()}
      />

      {noticeDialog}
    </Screen>
  );
}
