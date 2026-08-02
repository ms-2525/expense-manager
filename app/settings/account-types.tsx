/**
 * Manage account types — Settings → Masters → Account types (PRD §12.9 / §28.11).
 * List order via shared useManageSortableList + ManageSortableList (name = key).
 */

import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  countAccountsUsingType,
  createAccountType,
  deleteAccountType,
  listAccountTypes,
  openAppDatabase,
  reorderAccountTypes,
  updateAccountType,
  type AccountTypeRow,
} from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { CreditCardBadge } from '@/ui/components/CreditCardBadge';
import { ManageListToolbar } from '@/ui/components/ManageListToolbar';
import {
  ManageOriginChip,
  ManageSortableList,
} from '@/ui/components/ManageSortableList';
import { manageListStyles as base } from '@/ui/components/manageListStyles';
import { MasterEditorModal } from '@/ui/components/MasterEditorModal';
import { Screen } from '@/ui/components/Screen';
import { Toggle } from '@/ui/components/Toggle';
import {
  WarningDialog,
  type WarningDetail,
} from '@/ui/components/WarningDialog';
import { useManageSortableList } from '@/ui/hooks/useManageSortableList';
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
import { colors, space, textStyles } from '@/ui/theme/tokens';

type EditorState =
  | { mode: 'create' }
  | { mode: 'edit'; type: AccountTypeRow }
  | null;

type PendingTypeDelete = {
  type: AccountTypeRow;
  accountCount: number;
};

/** Natural key for account types is name (not a UUID). */
const getId = (row: AccountTypeRow) => row.name;

export default function AccountTypesScreen() {
  const { userId } = useDataMode();
  const { showNotice, showError, noticeDialog } = useNoticeDialog();
  const [editor, setEditor] = useState<EditorState>(null);
  const [editName, setEditName] = useState('');
  const [editIsCard, setEditIsCard] = useState(false);
  const [editorBusyAction, setEditorBusyAction] = useState<
    'save' | 'delete' | null
  >(null);
  const [pendingDelete, setPendingDelete] = useState<PendingTypeDelete | null>(
    null,
  );
  const [deleteConfirmBusy, setDeleteConfirmBusy] = useState(false);

  const fetchRows = useCallback(
    (db: Parameters<typeof listAccountTypes>[0], uid: string) =>
      listAccountTypes(db, uid),
    [],
  );

  const {
    rows,
    loading,
    busy,
    error,
    setError,
    load,
    onDragEnd,
    runAz,
  } = useManageSortableList<AccountTypeRow>({
    userId,
    getId,
    getSortKey: (row) => row.name,
    fetchRows,
    reorder: reorderAccountTypes,
    loadErrorFallback: 'Could not load types.',
  });

  const openCreate = useCallback(() => {
    setEditName('');
    setEditIsCard(false);
    setEditor({ mode: 'create' });
  }, []);

  const openEdit = useCallback((type: AccountTypeRow) => {
    setEditName(type.name);
    setEditIsCard(type.isCreditCard);
    setEditor({ mode: 'edit', type });
  }, []);

  async function saveEditor() {
    if (!userId || !editor || editorBusyAction) return;
    const name = editName.trim();
    if (!name) {
      showNotice('Name required', 'Enter a type name.');
      return;
    }
    Keyboard.dismiss();
    setEditorBusyAction('save');
    setError(null);
    try {
      const db = await openAppDatabase();
      if (editor.mode === 'create') {
        await createAccountType(db, userId, {
          name,
          isCreditCard: editIsCard,
        });
      } else {
        await updateAccountType(db, userId, editor.type.name, {
          name: editor.type.isSystem ? undefined : name,
          isCreditCard: editIsCard,
        });
      }
      // Reload under open modal, then unmount — Fabric-safe (no list+Modal race).
      await load();
      setEditor(null);
    } catch (e) {
      showError('Could not save', e);
    } finally {
      setEditorBusyAction(null);
    }
  }

  async function openDeleteWarning(type: AccountTypeRow) {
    if (type.isSystem || !userId || editorBusyAction || deleteConfirmBusy) {
      return;
    }
    setEditorBusyAction('delete');
    setError(null);
    try {
      const db = await openAppDatabase();
      const accountCount = await countAccountsUsingType(db, userId, type.name);
      setPendingDelete({ type, accountCount });
    } catch (e) {
      showError('Could not prepare delete', e);
    } finally {
      setEditorBusyAction(null);
    }
  }

  async function doDelete() {
    if (!userId || !pendingDelete || deleteConfirmBusy) return;
    const name = pendingDelete.type.name;
    setDeleteConfirmBusy(true);
    setError(null);
    try {
      const db = await openAppDatabase();
      await deleteAccountType(db, userId, name);
      await load();
      setPendingDelete(null);
      setEditor(null);
    } catch (e) {
      showError('Could not delete', e);
    } finally {
      setDeleteConfirmBusy(false);
    }
  }

  const deleteDetails: WarningDetail[] | undefined = (() => {
    if (!pendingDelete) return undefined;
    const { type, accountCount } = pendingDelete;
    const rows: WarningDetail[] = [
      { label: 'Type', value: type.name },
      {
        label: 'Accounts using it',
        value:
          accountCount === 0
            ? 'None'
            : `${accountCount} ${accountCount === 1 ? 'account' : 'accounts'}`,
      },
    ];
    if (accountCount > 0) {
      rows.push({
        label: 'On those accounts',
        value: 'Type set to blank',
      });
      if (type.isCreditCard) {
        rows.push({
          label: 'Card settings cleared',
          value: 'Limit, billing day, grace period',
        });
      }
    }
    return rows;
  })();

  if (loading) {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <View style={base.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['left', 'right', 'bottom']} contentStyle={base.body}>
      <ManageListToolbar
        busy={busy}
        addAccessibilityLabel="Add account type"
        onAz={() => void runAz('asc')}
        onZa={() => void runAz('desc')}
        onAdd={() => {
          if (!busy) openCreate();
        }}
      />

      <Text style={base.hint}>
        Tap ☰ to reorder, then Done. Cards slide open a gap; dashed outline is
        the drop slot.
      </Text>

      {error ? <Text style={base.error}>{error}</Text> : null}

      <ManageSortableList
        data={rows}
        keyExtractor={getId}
        busy={busy}
        onDragEnd={onDragEnd}
        onPressItem={openEdit}
        rowChrome={(item) => (item.isSystem ? 'system' : 'custom')}
        accessibilityLabel={(item) =>
          [
            item.name,
            item.isSystem ? 'System' : 'Custom',
            item.isCreditCard ? 'credit card behaviour on' : null,
          ]
            .filter(Boolean)
            .join(', ')
        }
        renderBody={(item) => (
          <>
            <View style={styles.titleRow}>
              <Text style={styles.rowTitle} numberOfLines={1}>
                {item.name}
              </Text>
              {item.isCreditCard ? <CreditCardBadge /> : null}
            </View>
            {item.isSystem ? (
              <ManageOriginChip label="System" variant="system" />
            ) : null}
          </>
        )}
      />

      <MasterEditorModal
        visible={editor != null}
        title={editor?.mode === 'edit' ? 'Edit type' : 'New type'}
        name={editName}
        onChangeName={setEditName}
        nameEditable={
          !(editor?.mode === 'edit' && editor.type.isSystem)
        }
        namePlaceholder="e.g. Investment"
        systemNote={
          editor?.mode === 'edit' && editor.type.isSystem
            ? 'System types keep their seed name.'
            : null
        }
        extraSnapshot={{ isCard: editIsCard }}
        busy={editorBusyAction != null}
        busyAction={editorBusyAction ?? 'save'}
        showDelete={
          editor?.mode === 'edit' && !editor.type.isSystem
        }
        onCancel={() => {
          if (!editorBusyAction) setEditor(null);
        }}
        onSave={() => void saveEditor()}
        onDelete={
          editor?.mode === 'edit' && !editor.type.isSystem
            ? () => void openDeleteWarning(editor.type)
            : undefined
        }
      >
        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>Credit card behaviour</Text>
          <Toggle
            value={editIsCard}
            onValueChange={setEditIsCard}
            disabled={editorBusyAction != null}
          />
        </View>
        <Text style={styles.switchHint}>
          When on: outstanding balance + card fields on accounts of this type.
        </Text>
      </MasterEditorModal>

      <WarningDialog
        visible={pendingDelete != null}
        tone="danger"
        title="Delete this type?"
        message={
          pendingDelete
            ? pendingDelete.accountCount === 0
              ? `Remove “${pendingDelete.type.name}” from your type list?`
              : `Remove “${pendingDelete.type.name}”? Accounts that use it will no longer have this type.`
            : ''
        }
        details={deleteDetails}
        footnote={
          pendingDelete &&
          pendingDelete.accountCount > 0 &&
          pendingDelete.type.isCreditCard
            ? 'Credit limit, billing day, and payment grace period on those accounts will also be cleared. This cannot be undone.'
            : 'This cannot be undone.'
        }
        cancelLabel="Keep type"
        confirmLabel="Delete type"
        confirmDestructive
        loading={deleteConfirmBusy}
        onCancel={() => {
          if (!deleteConfirmBusy) setPendingDelete(null);
        }}
        onConfirm={() => void doDelete()}
      />

      {noticeDialog}
    </Screen>
  );
}

const styles = StyleSheet.create({
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    minWidth: 0,
  },
  rowTitle: {
    ...textStyles.titleAboveSubtext,
    flexShrink: 1,
    lineHeight: 20,
    ...(Platform.OS === 'android' ? { includeFontPadding: false } : null),
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[12],
    marginTop: space[4],
  },
  switchLabel: {
    ...textStyles.titleAboveSubtext,
    flex: 1,
  },
  switchHint: {
    ...textStyles.subtext,
    marginTop: -space[4],
  },
});

