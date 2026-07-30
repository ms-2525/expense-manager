/**
 * Settings → Masters → Payment modes (PRD §12.4 / §12.9).
 */

import { useCallback, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import {
  countTransactionsUsingPaymentMode,
  createPaymentMode,
  deletePaymentMode,
  listPaymentModes,
  openAppDatabase,
  reorderPaymentModes,
  sortPaymentModesAlphabetically,
  updatePaymentMode,
  type PaymentMode,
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
  | { mode: 'edit'; row: PaymentMode }
  | null;

const getId = (row: PaymentMode) => row.id;

export default function PaymentModesScreen() {
  const { userId } = useDataMode();
  const { showNotice, showError, noticeDialog } = useNoticeDialog();
  const [editor, setEditor] = useState<EditorState>(null);
  const [editName, setEditName] = useState('');
  const [editIcon, setEditIcon] = useState('');
  const [pendingDelete, setPendingDelete] = useState<{
    row: PaymentMode;
    txnCount: number;
  } | null>(null);

  const fetchRows = useCallback(
    (db: Parameters<typeof listPaymentModes>[0], uid: string) =>
      listPaymentModes(db, uid),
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
  } = useManageSortableList<PaymentMode>({
    userId,
    getId,
    fetchRows,
    reorder: reorderPaymentModes,
    sortAlphabetically: sortPaymentModesAlphabetically,
    loadErrorFallback: 'Could not load payment modes.',
  });

  const openCreate = useCallback(() => {
    setEditName('');
    setEditIcon('');
    setEditor({ mode: 'create' });
  }, []);

  const openEdit = useCallback((row: PaymentMode) => {
    setEditName(row.name);
    setEditIcon(row.icon ?? '');
    setEditor({ mode: 'edit', row });
  }, []);

  async function saveEditor() {
    if (!userId || !editor) return;
    const name = editName.trim();
    if (!name) {
      showNotice('Name required', 'Enter a payment mode name.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const db = await openAppDatabase();
      const payload = { name, icon: editIcon.trim() || null };
      if (editor.mode === 'create') {
        await createPaymentMode(db, userId, payload);
      } else {
        await updatePaymentMode(db, userId, editor.row.id, payload);
      }
      setEditor(null);
      await load();
    } catch (e) {
      showError('Could not save', e);
    } finally {
      setBusy(false);
    }
  }

  async function openDeleteWarning(row: PaymentMode) {
    if (!userId || busy) return;
    setBusy(true);
    try {
      const db = await openAppDatabase();
      const txnCount = await countTransactionsUsingPaymentMode(
        db,
        userId,
        row.id,
      );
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
      await deletePaymentMode(db, userId, pendingDelete.row.id);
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
        { label: 'Mode', value: pendingDelete.row.name },
        {
          label: 'Transactions',
          value:
            pendingDelete.txnCount === 0
              ? 'None'
              : `${pendingDelete.txnCount} will clear payment mode`,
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
        addAccessibilityLabel="Add payment mode"
        onAz={() => void runAz('asc')}
        onZa={() => void runAz('desc')}
        onAdd={() => {
          if (!busy) openCreate();
        }}
      />
      <Text style={styles.hint}>
        Drag ☰ to reorder. Order is used on transaction forms later.
      </Text>
      {error ? <Text style={styles.error}>{error}</Text> : null}

      <ManageSortableList
        data={rows}
        keyExtractor={getId}
        busy={busy}
        onDragEnd={onDragEnd}
        onPressItem={openEdit}
        rowChrome={() => 'custom'}
        renderBody={(item) => (
          <>
            <ManageRowTitle title={item.name} iconKey={item.icon} />
            <ManageOriginChip label="Global" variant="custom" />
          </>
        )}
      />

      <MasterEditorModal
        visible={editor != null}
        title={editor?.mode === 'edit' ? 'Edit payment mode' : 'New payment mode'}
        name={editName}
        onChangeName={setEditName}
        namePlaceholder="e.g. UPI"
        showIconKey
        iconKey={editIcon}
        onChangeIconKey={setEditIcon}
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
        title="Delete this payment mode?"
        message={
          pendingDelete
            ? pendingDelete.txnCount === 0
              ? `Remove “${pendingDelete.row.name}”?`
              : `Remove “${pendingDelete.row.name}”? Linked transactions will no longer have a payment mode.`
            : ''
        }
        details={deleteDetails}
        footnote="This cannot be undone."
        cancelLabel="Keep mode"
        confirmLabel="Delete mode"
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
