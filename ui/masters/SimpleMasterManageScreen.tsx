/**
 * Config-driven Settings manage flow for simple masters
 * (tags / payees / payment modes) — list + toolbar + editor + delete warning.
 * Entity screens pass copy + storage seams only (ticket 04b).
 */

import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { Keyboard, Text, View } from 'react-native';

import {
  openAppDatabase,
  type AppDatabase,
} from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { recordMasterEmojiUsed } from '@/storage/prefs/masterEmojiPicker';
import { SearchQueryField } from '@/ui/components/SearchQueryField';
import { ManageListToolbar } from '@/ui/components/ManageListToolbar';
import {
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
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { useManageSortableList } from '@/ui/hooks/useManageSortableList';
import {
  ManageListEmpty,
  type ManageListEmptyIcon,
} from '@/ui/masters/ManageListEmpty';
import { useManageListSearch } from '@/ui/masters/useManageListSearch';
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
import { useAccountScopedPathTitle } from '@/ui/navigation/useAccountPathTitle';
import { listRefreshPaint } from '@/ui/presentation/listRefreshPaint';
import { colors } from '@/ui/theme/tokens';

export type SimpleMasterManageConfig<T> = {
  /** For a11y / product copy. */
  entityLabel: string;
  loadErrorFallback: string;
  addAccessibilityLabel: string;
  /** Optional instructional line under the toolbar. */
  hint?: string;
  emptyTitle: string;
  emptyBody: string;
  emptyIcon: ManageListEmptyIcon;
  namePlaceholder: string;
  nameRequiredBody: string;
  editorTitleCreate: string;
  editorTitleEdit: string;
  /** Editor field title (default Name). */
  nameLabel?: string;
  /**
   * Fixed editor prefix (e.g. `#` for tags). Display-only in the field;
   * use `normalizeName` so storage stays bare.
   */
  namePrefix?: string;
  nameSuffix?: string;
  nameKeyboardType?: 'default' | 'decimal-pad' | 'number-pad' | 'numeric';
  nameAutoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  /** Normalize name before validate/save (tags strip leading `#`). */
  normalizeName?: (raw: string) => string;
  /**
   * List / delete-copy label. Defaults to raw `getName`.
   * Tags use `#` + name for display while storage stays bare.
   */
  formatDisplayName?: (row: T) => string;
  /** Icon field only where product has icons (payees, modes — not tags). */
  showIcon: boolean;
  deleteTitle: string;
  deleteCancelLabel: string;
  deleteConfirmLabel: string;
  /** Row label in WarningDialog details (e.g. "Tag"). */
  deleteDetailEntityLabel: string;
  /** Impact row label (e.g. "Transactions"). */
  deleteDetailImpactLabel: string;
  messageWhenNoImpact: (name: string) => string;
  messageWhenImpact: (name: string) => string;
  impactNoneValue: string;
  impactValue: (count: number) => string;
  getId: (row: T) => string;
  getName: (row: T) => string;
  /**
   * A→Z sort key. Defaults to `getName`. Cashback uses zero-padded bp so
   * order matches numeric percent (same key as storage).
   */
  getSortKey?: (row: T) => string;
  getIcon?: (row: T) => string | null | undefined;
  fetchRows: (db: AppDatabase, userId: string) => Promise<T[]>;
  /** Dense reorder — A→Z and drag share this write path. */
  reorder: (
    db: AppDatabase,
    userId: string,
    orderedIds: string[],
  ) => Promise<void>;
  create: (
    db: AppDatabase,
    userId: string,
    input: { name: string; icon?: string | null },
  ) => Promise<T>;
  update: (
    db: AppDatabase,
    userId: string,
    id: string,
    input: { name: string; icon?: string | null },
  ) => Promise<T>;
  remove: (db: AppDatabase, userId: string, id: string) => Promise<void>;
  countImpact: (
    db: AppDatabase,
    userId: string,
    id: string,
  ) => Promise<number>;
  /** Search haystack besides the display name (e.g. payee aliases). */
  getSearchHaystack?: (row: T) => string;
  /** Optional second line under the row title. */
  renderRowBelowTitle?: (row: T) => ReactNode;
  emptyEditorExtra?: unknown;
  getEditorExtra?: (row: T) => unknown;
  renderEditorExtra?: (
    extra: unknown,
    onChange: (next: unknown) => void,
    ctx: {
      mode: 'create' | 'edit';
      name: string;
      rows: T[];
      editingId: string | null;
      onInvalid: (message: string) => void;
      disabled: boolean;
    },
  ) => ReactNode;
  saveEditorExtra?: (
    db: AppDatabase,
    userId: string,
    saved: T,
    extra: unknown,
  ) => Promise<void>;
  validateEditorExtra?: (name: string, extra: unknown) => string | null;
  /**
   * Notice title when `renderEditorExtra` reports an invalid chip/entry via
   * `onInvalid`. Defaults to a neutral title; features pass their own copy
   * (payee aliases: 'Could not add alias').
   */
  extraInvalidTitle?: string;
};

type EditorState<T> =
  | { mode: 'create' }
  | { mode: 'edit'; row: T }
  | null;

/** Stable row chrome so typing in the editor does not re-render the list. */
function manageRowChromeCustom(): 'custom' {
  return 'custom';
}

export function SimpleMasterManageScreen<T>({
  config,
  accountId,
  pathRoot,
}: {
  config: SimpleMasterManageConfig<T>;
  /**
   * When set, manage list is for one Account-wise account (Option A).
   * List scope is already baked into `config`; used for path title.
   */
  accountId?: string | null;
  /**
   * Stack root label (e.g. "Payees"). With `accountId`, header becomes
   * `Payees › Account` via the shared path title.
   */
  pathRoot?: string;
}) {
  const { userId } = useDataMode();
  const { showNotice, showError, noticeDialog } = useNoticeDialog();
  const [editor, setEditor] = useState<EditorState<T>>(null);
  const [editName, setEditName] = useState('');
  const [editIcon, setEditIcon] = useState('');
  const [editorExtra, setEditorExtra] = useState<unknown>(
    config.emptyEditorExtra ?? null,
  );
  const [editorBusyAction, setEditorBusyAction] = useState<
    'save' | 'delete' | null
  >(null);
  const [pendingDelete, setPendingDelete] = useState<{
    row: T;
    impactCount: number;
  } | null>(null);
  const [deleteConfirmBusy, setDeleteConfirmBusy] = useState(false);

  useAccountScopedPathTitle(pathRoot ?? '', accountId);

  const fetchRows = useCallback(
    (db: AppDatabase, uid: string) => config.fetchRows(db, uid),
    [config],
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
  } = useManageSortableList<T>({
    userId,
    getId: config.getId,
    getSortKey: config.getSortKey ?? config.getName,
    fetchRows,
    reorder: config.reorder,
    loadErrorFallback: config.loadErrorFallback,
  });

  const openCreate = useCallback(() => {
    setEditName('');
    setEditIcon('');
    setEditorExtra(config.emptyEditorExtra ?? null);
    setEditor({ mode: 'create' });
  }, [config.emptyEditorExtra]);

  const displayName = useCallback(
    (row: T) => config.formatDisplayName?.(row) ?? config.getName(row),
    [config],
  );

  const getHaystack = useCallback(
    (row: T) => config.getSearchHaystack?.(row) ?? displayName(row),
    [config, displayName],
  );

  const {
    searchOpen,
    searchQuery,
    setSearchQuery,
    visibleRows,
    searching,
    toggleSearch,
    closeSearch,
  } = useManageListSearch(rows, getHaystack);

  const openEdit = useCallback(
    (row: T) => {
      // Editor value is always bare storage name (prefix is chrome only).
      const bare = config.normalizeName
        ? config.normalizeName(config.getName(row))
        : config.getName(row);
      setEditName(bare);
      setEditIcon(config.getIcon?.(row) ?? '');
      setEditorExtra(
        config.getEditorExtra ? config.getEditorExtra(row) : null,
      );
      setEditor({ mode: 'edit', row });
    },
    [config],
  );

  async function saveEditor() {
    if (!userId || !editor || editorBusyAction) return;
    const name = config.normalizeName
      ? config.normalizeName(editName)
      : editName.trim();
    if (!name) {
      showNotice('Name required', config.nameRequiredBody);
      return;
    }
    const extraError = config.validateEditorExtra?.(name, editorExtra);
    if (extraError) {
      showNotice('Could not save', extraError);
      return;
    }
    // Soft keyboard under CenteredOverlay can thrash mount ops on close.
    Keyboard.dismiss();
    setEditorBusyAction('save');
    setError(null);
    try {
      const db = await openAppDatabase();
      const payload = config.showIcon
        ? { name, icon: editIcon }
        : { name };
      const saved =
        editor.mode === 'create'
          ? await config.create(db, userId, payload)
          : await config.update(db, userId, config.getId(editor.row), payload);
      if (config.saveEditorExtra) {
        await config.saveEditorExtra(db, userId, saved, editorExtra);
      }
      if (config.showIcon) {
        void recordMasterEmojiUsed(editIcon);
      }
      // Reload under open modal, then unmount — avoids Fabric addViewAt race
      // when Modal teardown and Sortable list rewrite land in the same frame.
      await load();
      setEditor(null);
    } catch (e) {
      showError('Could not save', e);
    } finally {
      setEditorBusyAction(null);
    }
  }

  async function openDeleteWarning(row: T) {
    if (!userId || editorBusyAction || deleteConfirmBusy) return;
    setEditorBusyAction('delete');
    try {
      const db = await openAppDatabase();
      const impactCount = await config.countImpact(
        db,
        userId,
        config.getId(row),
      );
      setPendingDelete({ row, impactCount });
    } catch (e) {
      showError('Could not prepare delete', e);
    } finally {
      setEditorBusyAction(null);
    }
  }

  async function doDelete() {
    if (!userId || !pendingDelete || deleteConfirmBusy) return;
    setDeleteConfirmBusy(true);
    try {
      const db = await openAppDatabase();
      await config.remove(db, userId, config.getId(pendingDelete.row));
      await load();
      setPendingDelete(null);
      setEditor(null);
    } catch (e) {
      showError('Could not delete', e);
    } finally {
      setDeleteConfirmBusy(false);
    }
  }

  const deleteDetails: WarningDetail[] | undefined = pendingDelete
    ? [
        {
          label: config.deleteDetailEntityLabel,
          value: displayName(pendingDelete.row),
        },
        {
          label: config.deleteDetailImpactLabel,
          value:
            pendingDelete.impactCount === 0
              ? config.impactNoneValue
              : config.impactValue(pendingDelete.impactCount),
        },
      ]
    : undefined;

  const renderRowBody = useCallback(
    (item: T) => (
      <>
        <ManageRowTitle
          title={displayName(item)}
          icon={config.showIcon ? config.getIcon?.(item) : undefined}
        />
        {config.renderRowBelowTitle?.(item)}
      </>
    ),
    [config, displayName],
  );

  const emptyList = useMemo(
    () => (
      <ManageListEmpty
        searching={searching}
        icon={config.emptyIcon}
        title={config.emptyTitle}
        body={config.emptyBody}
        actionLabel={config.addAccessibilityLabel}
        onAction={() => {
          if (!busy) openCreate();
        }}
      />
    ),
    [
      searching,
      config.emptyIcon,
      config.emptyTitle,
      config.emptyBody,
      config.addAccessibilityLabel,
      busy,
      openCreate,
    ],
  );

  const paint = listRefreshPaint({
    loading,
    error,
    rowCount: rows.length,
  });

  if (paint === 'loading') {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <View style={styles.centered}>
          <LoadingSpinner />
        </View>
      </Screen>
    );
  }

  if (paint === 'error') {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <View style={styles.centered}>
          <LoadErrorState
            title="Could not load list"
            body={error ?? config.loadErrorFallback}
            onRetry={() => void load()}
          />
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['left', 'right', 'bottom']} contentStyle={styles.body}>
      <ManageListToolbar
        busy={busy}
        addAccessibilityLabel={config.addAccessibilityLabel}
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
      {config.hint ? <Text style={styles.hint}>{config.hint}</Text> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}

      <ManageSortableList
        data={visibleRows}
        keyExtractor={config.getId}
        busy={busy}
        sortableEnabled={!searchOpen}
        onDragEnd={onDragEnd}
        onPressItem={openEdit}
        rowChrome={manageRowChromeCustom}
        empty={emptyList}
        renderBody={renderRowBody}
      />

      <MasterEditorModal
        visible={editor != null}
        title={
          editor?.mode === 'edit'
            ? config.editorTitleEdit
            : config.editorTitleCreate
        }
        name={editName}
        // Echo the raw typed text: the buffered input requires an exact echo
        // while typing (normalize on open/save, not per keystroke).
        onChangeName={setEditName}
        nameLabel={config.nameLabel}
        namePlaceholder={config.namePlaceholder}
        namePrefix={config.namePrefix}
        nameSuffix={config.nameSuffix}
        nameKeyboardType={config.nameKeyboardType}
        nameAutoCapitalize={config.nameAutoCapitalize}
        showIcon={config.showIcon}
        icon={editIcon}
        onChangeIcon={config.showIcon ? setEditIcon : undefined}
        extraSnapshot={editorExtra}
        busy={editorBusyAction != null}
        busyAction={editorBusyAction ?? 'save'}
        showDelete={editor?.mode === 'edit'}
        onCancel={() => {
          if (!editorBusyAction) setEditor(null);
        }}
        onSave={saveEditor}
        onDelete={
          editor?.mode === 'edit'
            ? () => openDeleteWarning(editor.row)
            : undefined
        }
      >
        {editor && config.renderEditorExtra
          ? config.renderEditorExtra(editorExtra, setEditorExtra, {
              mode: editor.mode,
              name: editName,
              rows,
              editingId:
                editor.mode === 'edit' ? config.getId(editor.row) : null,
              onInvalid: (message) =>
                showNotice(config.extraInvalidTitle ?? 'Could not add', message),
              disabled: editorBusyAction != null,
            })
          : null}
      </MasterEditorModal>

      <WarningDialog
        visible={pendingDelete != null}
        tone="danger"
        title={config.deleteTitle}
        message={
          pendingDelete
            ? pendingDelete.impactCount === 0
              ? config.messageWhenNoImpact(displayName(pendingDelete.row))
              : config.messageWhenImpact(displayName(pendingDelete.row))
            : ''
        }
        details={deleteDetails}
        footnote="This cannot be undone."
        cancelLabel={config.deleteCancelLabel}
        confirmLabel={config.deleteConfirmLabel}
        confirmDestructive
        loading={deleteConfirmBusy}
        onCancel={() => {
          if (!deleteConfirmBusy) setPendingDelete(null);
        }}
        onConfirm={doDelete}
      />

      {noticeDialog}
    </Screen>
  );
}
