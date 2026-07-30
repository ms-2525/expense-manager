/**
 * Manage account types — Settings → Masters → Account types (PRD §12.9 / §28.11).
 * List order via shared useManageSortableList + ManageSortableList (name = key).
 */

import { Ionicons } from '@expo/vector-icons';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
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
  sortAccountTypesAlphabetically,
  updateAccountType,
  type AccountTypeRow,
} from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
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
import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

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
  const [pendingDelete, setPendingDelete] = useState<PendingTypeDelete | null>(
    null,
  );

  const fetchRows = useCallback(
    (db: Parameters<typeof listAccountTypes>[0], uid: string) =>
      listAccountTypes(db, uid),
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
  } = useManageSortableList<AccountTypeRow>({
    userId,
    getId,
    fetchRows,
    reorder: reorderAccountTypes,
    sortAlphabetically: sortAccountTypesAlphabetically,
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
    if (!userId || !editor) return;
    const name = editName.trim();
    if (!name) {
      showNotice('Name required', 'Enter a type name.');
      return;
    }
    setBusy(true);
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
      setEditor(null);
      await load();
    } catch (e) {
      showError('Could not save', e);
    } finally {
      setBusy(false);
    }
  }

  async function openDeleteWarning(type: AccountTypeRow) {
    if (type.isSystem || !userId || busy) return;
    setBusy(true);
    setError(null);
    try {
      const db = await openAppDatabase();
      const accountCount = await countAccountsUsingType(db, userId, type.name);
      setPendingDelete({ type, accountCount });
    } catch (e) {
      showError('Could not prepare delete', e);
    } finally {
      setBusy(false);
    }
  }

  async function doDelete() {
    if (!userId || !pendingDelete) return;
    const name = pendingDelete.type.name;
    setBusy(true);
    setError(null);
    try {
      const db = await openAppDatabase();
      await deleteAccountType(db, userId, name);
      setPendingDelete(null);
      setEditor(null);
      await load();
    } catch (e) {
      showError('Could not delete', e);
    } finally {
      setBusy(false);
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
        Drag the ☰ handle to reorder. Cards slide open a gap; dashed outline is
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
              {item.isCreditCard ? (
                <View
                  style={styles.ccBadge}
                  accessibilityLabel="Credit card behaviour on"
                >
                  <Text style={styles.ccBadgeText}>CC</Text>
                  <Ionicons
                    name="checkmark"
                    size={13}
                    color={colors.primaryBright}
                  />
                </View>
              ) : null}
            </View>
            <ManageOriginChip
              label={item.isSystem ? 'System' : 'Custom'}
              variant={item.isSystem ? 'system' : 'custom'}
            />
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
        busy={busy}
        showDelete={
          editor?.mode === 'edit' && !editor.type.isSystem
        }
        onCancel={() => setEditor(null)}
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
            disabled={busy}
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

const styles = StyleSheet.create({
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    minWidth: 0,
  },
  rowTitle: {
    flexShrink: 1,
    fontFamily: fonts.semibold,
    fontSize: fontSize.lg,
    lineHeight: 22,
    color: colors.textPrimary,
    ...(Platform.OS === 'android' ? { includeFontPadding: false } : null),
  },
  ccBadge: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: space[8],
    paddingVertical: space[4],
    borderRadius: radii.pill,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: 'rgba(61, 130, 255, 0.35)',
  },
  ccBadgeText: {
    fontFamily: fonts.bold,
    fontSize: fontSize['2xs'],
    letterSpacing: 0.4,
    color: colors.primaryBright,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[12],
    marginTop: space[4],
  },
  switchLabel: {
    flex: 1,
    fontFamily: fonts.semibold,
    fontSize: fontSize.base,
    color: colors.textPrimary,
  },
  switchHint: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    marginTop: -space[4],
  },
});
