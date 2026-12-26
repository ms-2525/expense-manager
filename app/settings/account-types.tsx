/**
 * Manage account types — Settings → Masters → Account types (PRD §12.9 / §28.11).
 * List order via shared useManageSortableList + ManageSortableList (name = key).
 * Toggle: group Home + Accounts under these types (order = this list).
 */

import { useFocusEffect, useNavigation } from 'expo-router';
import { useCallback, useLayoutEffect, useMemo, useState } from 'react';
import {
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
  getUserProfile,
  listAccountTypes,
  openAppDatabase,
  reorderAccountTypes,
  updateAccountType,
  updateGroupAccountsByType,
  type AccountTypeRow,
} from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { CreditCardBadge } from '@/ui/components/CreditCardBadge';
import { SearchQueryField } from '@/ui/components/SearchQueryField';
import { ManageListToolbar } from '@/ui/components/ManageListToolbar';
import {
  ManageOriginChip,
  ManageSortableList,
} from '@/ui/components/ManageSortableList';
import { manageListStyles as base } from '@/ui/components/manageListStyles';
import { MasterEditorModal } from '@/ui/components/MasterEditorModal';
import { ManageListEmpty } from '@/ui/masters/ManageListEmpty';
import { Screen } from '@/ui/components/Screen';
import { Toggle } from '@/ui/components/Toggle';
import {
  WarningDialog,
  type WarningDetail,
} from '@/ui/components/WarningDialog';
import { useManageSortableList } from '@/ui/hooks/useManageSortableList';
import { useManageListSearch } from '@/ui/masters/useManageListSearch';
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
import { useCardPaymentReminderChrome } from '@/ui/cards/useCardPaymentReminderChrome';
import { listRefreshPaint } from '@/ui/presentation/listRefreshPaint';
import { stackHeaderActionsStyle } from '@/ui/components/AppHeader';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { colors, fonts, fontSize, radii, space, textStyles } from '@/ui/theme/tokens';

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
  const navigation = useNavigation();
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
  const [groupAccountsByType, setGroupAccountsByType] = useState(false);
  const [prefBusy, setPrefBusy] = useState(false);

  const cardReminderChrome = useCardPaymentReminderChrome(
    userId ? { userId } : null,
  );

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () =>
        cardReminderChrome.headerButton
          ? (
            <View style={stackHeaderActionsStyle.row}>
              {cardReminderChrome.headerButton}
            </View>
          )
          : undefined,
    });
  }, [navigation, cardReminderChrome.headerButton]);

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

  const getTypeName = useCallback((row: AccountTypeRow) => row.name, []);
  const {
    searchOpen,
    searchQuery,
    setSearchQuery,
    visibleRows,
    searching,
    toggleSearch,
    closeSearch,
  } = useManageListSearch(rows, getTypeName);

  const loadPref = useCallback(async () => {
    if (!userId) return;
    try {
      const db = await openAppDatabase();
      const profile = await getUserProfile(db, userId);
      setGroupAccountsByType(profile?.groupAccountsByType ?? false);
    } catch {
      // List still works; leave toggle at last known value.
    }
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      void loadPref();
    }, [loadPref]),
  );

  const onToggleGroupAccounts = useCallback(
    async (next: boolean) => {
      if (!userId || prefBusy) return;
      const previous = groupAccountsByType;
      setGroupAccountsByType(next);
      setPrefBusy(true);
      try {
        const db = await openAppDatabase();
        await updateGroupAccountsByType(db, userId, next);
      } catch (e) {
        setGroupAccountsByType(previous);
        showError('Could not save preference', e);
      } finally {
        setPrefBusy(false);
      }
    },
    [userId, prefBusy, groupAccountsByType, showError],
  );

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

  const rowChrome = useCallback(
    (item: AccountTypeRow) =>
      item.isSystem ? ('system' as const) : ('custom' as const),
    [],
  );
  const rowAccessibilityLabel = useCallback(
    (item: AccountTypeRow) =>
      [
        item.name,
        item.isSystem ? 'System' : 'Custom',
        item.isCreditCard ? 'credit card behaviour on' : null,
      ]
        .filter(Boolean)
        .join(', '),
    [],
  );
  const renderRowBody = useCallback(
    (item: AccountTypeRow) => (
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
    ),
    [],
  );
  const emptyList = useMemo(
    () => (
      <ManageListEmpty
        searching={searching}
        icon="layers-outline"
        title="No account types yet"
        body="Add Bank, Card, or another group for Home and Accounts."
        actionLabel="Add account type"
        onAction={() => {
          if (!busy) openCreate();
        }}
      />
    ),
    [searching, busy, openCreate],
  );

  const paint = listRefreshPaint({
    loading,
    error,
    rowCount: rows.length,
  });

  if (paint === 'loading') {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <View style={base.centered}>
          <LoadingSpinner />
        </View>
      </Screen>
    );
  }

  if (paint === 'error') {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <View style={base.centered}>
          <LoadErrorState
            title="Could not load account types"
            body={error ?? 'Could not load account types.'}
            onRetry={() => void load()}
          />
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['left', 'right', 'bottom']} contentStyle={base.body}>
      <View style={styles.prefCard}>
        <View style={styles.prefText}>
          <Text style={styles.prefTitle}>Group accounts by type</Text>
          <Text style={styles.prefHint}>
            When on, Home and Accounts show accounts under each type. Type order
            follows this list; only accounts are sorted inside a type. Unused
            types stay hidden.
          </Text>
        </View>
        <Toggle
          value={groupAccountsByType}
          onValueChange={(next) => void onToggleGroupAccounts(next)}
          disabled={prefBusy || busy}
        />
      </View>

      <ManageListToolbar
        busy={busy}
        addAccessibilityLabel="Add account type"
        onAz={() => void runAz('asc')}
        onZa={() => void runAz('desc')}
        onSearch={toggleSearch}
        searchActive={searchOpen}
        onAdd={() => {
          if (!busy) openCreate();
        }}
      />
      {searchOpen ? (
        <SearchQueryField
          value={searchQuery}
          onChangeText={setSearchQuery}
          onClose={closeSearch}
        />
      ) : null}

      {error ? <Text style={base.error}>{error}</Text> : null}

      <ManageSortableList
        data={visibleRows}
        sortableEnabled={!searchOpen}
        empty={emptyList}
        keyExtractor={getId}
        busy={busy}
        onDragEnd={onDragEnd}
        onPressItem={openEdit}
        rowChrome={rowChrome}
        accessibilityLabel={rowAccessibilityLabel}
        renderBody={renderRowBody}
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
        onSave={saveEditor}
        onDelete={
          editor?.mode === 'edit' && !editor.type.isSystem
            ? () => openDeleteWarning(editor.type)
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
        onConfirm={doDelete}
      />

      {noticeDialog}
      {cardReminderChrome.dialog}
    </Screen>
  );
}

const styles = StyleSheet.create({
  prefCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[12],
    marginBottom: space[12],
    paddingHorizontal: space[12],
    paddingVertical: space[12],
    borderRadius: radii.card,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
  },
  prefText: {
    flex: 1,
    minWidth: 0,
    gap: space[4],
  },
  prefTitle: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
    color: colors.textPrimary,
  },
  prefHint: {
    ...textStyles.subtext,
  },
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

