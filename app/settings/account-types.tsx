/**
 * Manage account types — Settings → Accounts → Account types (PRD §12.9 / §28.11).
 *
 * Reorder via `react-native-sortables` (Sortable.Grid, 1 column):
 * - Built for Reanimated + Gesture Handler (Expo / New Architecture)
 * - Live insertion gaps while dragging (other cards make room)
 * - Drop indicator shows target slot
 * - onDragEnd → update memory order + UPDATE sort_order only (no delete/recreate)
 *
 * Docs: https://react-native-sortables-docs.vercel.app/
 */

import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, { useAnimatedRef } from 'react-native-reanimated';
import Sortable, {
  type SortableGridDragEndParams,
  type SortableGridRenderItem,
} from 'react-native-sortables';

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
import { Button } from '@/ui/components/Button';
import { ManageListToolbar } from '@/ui/components/ManageListToolbar';
import { Screen } from '@/ui/components/Screen';
import { Toggle } from '@/ui/components/Toggle';
import {
  WarningDialog,
  type WarningDetail,
} from '@/ui/components/WarningDialog';
import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

type EditorState =
  | { mode: 'create' }
  | { mode: 'edit'; type: AccountTypeRow }
  | null;

type PendingTypeDelete = {
  type: AccountTypeRow;
  accountCount: number;
};

export default function AccountTypesScreen() {
  const { userId } = useDataMode();
  const [types, setTypes] = useState<AccountTypeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editor, setEditor] = useState<EditorState>(null);
  const [editName, setEditName] = useState('');
  const [editIsCard, setEditIsCard] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<PendingTypeDelete | null>(
    null,
  );

  const typesRef = useRef(types);
  typesRef.current = types;
  const pendingNamesRef = useRef<string[] | null>(null);
  const writeChainRef = useRef(Promise.resolve());
  const scrollableRef = useAnimatedRef<Animated.ScrollView>();

  const load = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      setError('Profile not ready.');
      return;
    }
    try {
      const db = await openAppDatabase();
      const rows = await listAccountTypes(db, userId);
      typesRef.current = rows;
      setTypes(rows);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load types.');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  /** Background UPDATE of sort_order only — never reloads the list. */
  const persistNames = useCallback(
    (names: string[]) => {
      if (!userId || names.length === 0) return;
      pendingNamesRef.current = names;
      writeChainRef.current = writeChainRef.current
        .catch(() => undefined)
        .then(async () => {
          const latest = pendingNamesRef.current;
          if (!latest || !userId) return;
          pendingNamesRef.current = null;
          try {
            const db = await openAppDatabase();
            await reorderAccountTypes(db, userId, latest);
          } catch (e) {
            // Revert optimistic order if persist fails.
            setError(
              e instanceof Error ? e.message : 'Could not save order.',
            );
            await load();
          }
        });
    },
    [userId, load],
  );

  const runAz = useCallback(
    async (direction: 'asc' | 'desc') => {
      if (!userId || busy) return;
      setBusy(true);
      setError(null);
      try {
        await writeChainRef.current.catch(() => undefined);
        const db = await openAppDatabase();
        const next = await sortAccountTypesAlphabetically(
          db,
          userId,
          direction,
        );
        typesRef.current = next;
        setTypes(next);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Could not sort.');
      } finally {
        setBusy(false);
      }
    },
    [userId, busy],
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

  /**
   * Library already computed the new array order (live gaps + correct drop slot).
   * Trust `data` — same row objects, new sequence only.
   */
  const onDragEnd = useCallback(
    ({ data, fromIndex, toIndex }: SortableGridDragEndParams<AccountTypeRow>) => {
      if (!userId) return;
      if (fromIndex === toIndex) return;
      typesRef.current = data;
      setTypes(data);
      persistNames(data.map((t) => t.name));
    },
    [userId, persistNames],
  );

  const renderItem = useCallback<SortableGridRenderItem<AccountTypeRow>>(
    ({ item }) => (
      <View
        style={[
          styles.row,
          item.isSystem ? styles.rowSystem : styles.rowCustom,
        ]}
        accessibilityLabel={[
          item.name,
          item.isSystem ? 'System' : 'Custom',
          item.isCreditCard ? 'credit card behaviour on' : null,
        ]
          .filter(Boolean)
          .join(', ')}
      >
        <Sortable.Touchable
          onTap={() => openEdit(item)}
          style={styles.rowBody}
        >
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
          <View
            style={[
              styles.originChip,
              item.isSystem ? styles.originChipSystem : styles.originChipCustom,
            ]}
          >
            <Text
              style={[
                styles.originChipText,
                item.isSystem
                  ? styles.originChipTextSystem
                  : styles.originChipTextCustom,
              ]}
            >
              {item.isSystem ? 'System' : 'Custom'}
            </Text>
          </View>
        </Sortable.Touchable>

        {/* › and ☰ side-by-side at the top-right. */}
        <View style={styles.rowTrail}>
          <Ionicons
            name="chevron-forward"
            size={18}
            color={colors.textMuted}
          />
          <Sortable.Handle style={styles.handleWrap}>
            <View style={styles.handleHit} pointerEvents="none">
              <Ionicons name="menu" size={20} color={colors.textMuted} />
            </View>
          </Sortable.Handle>
        </View>
      </View>
    ),
    [openEdit],
  );

  async function saveEditor() {
    if (!userId || !editor) return;
    const name = editName.trim();
    if (!name) {
      Alert.alert('Name required', 'Enter a type name.');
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
      Alert.alert(
        'Could not save',
        e instanceof Error ? e.message : 'Please try again.',
      );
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
      Alert.alert(
        'Could not prepare delete',
        e instanceof Error ? e.message : 'Please try again.',
      );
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
      Alert.alert(
        'Could not delete',
        e instanceof Error ? e.message : 'Please try again.',
      );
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
      // Card-only fields exist only for credit-card types — don't mention otherwise.
      if (type.isCreditCard) {
        rows.push({
          label: 'Card settings cleared',
          value: 'Limit, billing day, grace period',
        });
      }
    }
    return rows;
  })();

  const onAz = useCallback(() => {
    void runAz('asc');
  }, [runAz]);
  const onZa = useCallback(() => {
    void runAz('desc');
  }, [runAz]);
  const onAdd = useCallback(() => {
    if (!busy) openCreate();
  }, [busy, openCreate]);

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
        addAccessibilityLabel="Add account type"
        onAz={onAz}
        onZa={onZa}
        onAdd={onAdd}
      />

      <Text style={styles.hint}>
        Drag the ☰ handle to reorder. Cards slide open a gap; dashed outline is
        the drop slot.
      </Text>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Animated.ScrollView
        ref={scrollableRef}
        style={styles.flex}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
      >
        <Sortable.Grid
          columns={1}
          data={types}
          renderItem={renderItem}
          keyExtractor={(item) => item.name}
          rowGap={space[8]}
          customHandle
          sortEnabled={!busy}
          // Insertion strategy: other items make room at the target index.
          strategy="insert"
          reorderTriggerOrigin="center"
          // Visual selection + placement (what the homebrew drag was missing).
          showDropIndicator
          dropIndicatorStyle={styles.dropIndicator}
          activeItemScale={1.04}
          activeItemOpacity={1}
          inactiveItemOpacity={0.55}
          inactiveItemScale={0.98}
          dragActivationDelay={120}
          overDrag="vertical"
          scrollableRef={scrollableRef}
          onDragEnd={onDragEnd}
        />
      </Animated.ScrollView>

      <Modal
        visible={editor != null}
        transparent
        animationType="fade"
        onRequestClose={() => setEditor(null)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setEditor(null)}
        />
        <View style={styles.modalCard}>
          <Text style={styles.modalTitle}>
            {editor?.mode === 'edit' ? 'Edit type' : 'New type'}
          </Text>
          <Text style={styles.fieldLabel}>Name</Text>
          <TextInput
            value={editName}
            onChangeText={setEditName}
            editable={
              !busy && !(editor?.mode === 'edit' && editor.type.isSystem)
            }
            placeholder="e.g. Investment"
            placeholderTextColor={colors.textMuted}
            style={[
              styles.input,
              editor?.mode === 'edit' &&
                editor.type.isSystem &&
                styles.inputDisabled,
            ]}
            autoCapitalize="words"
          />
          {editor?.mode === 'edit' && editor.type.isSystem ? (
            <Text style={styles.systemNote}>
              System types keep their seed name.
            </Text>
          ) : null}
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
          <View style={styles.modalActions}>
            <Button
              label="Cancel"
              variant="warning"
              onPress={() => setEditor(null)}
              disabled={busy}
              style={styles.modalBtn}
            />
            {editor?.mode === 'edit' && !editor.type.isSystem ? (
              <Button
                label="Delete"
                variant="danger"
                onPress={() => void openDeleteWarning(editor.type)}
                disabled={busy}
                style={styles.modalBtn}
              />
            ) : null}
            <Button
              label="Save"
              variant="success"
              onPress={() => void saveEditor()}
              loading={busy}
              disabled={busy}
              style={styles.modalBtn}
            />
          </View>
        </View>
      </Modal>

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
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  body: { flex: 1 },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hint: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    marginBottom: space[12],
  },
  error: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.moneyNegative,
    marginBottom: space[8],
  },
  list: {
    paddingBottom: space[24],
  },
  row: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[6],
    paddingHorizontal: space[12],
    paddingVertical: space[12],
    borderRadius: radii.card,
    borderWidth: 1.5,
  },
  /** Built-in types — muted grey. */
  rowSystem: {
    backgroundColor: 'rgba(127, 139, 164, 0.12)',
    borderColor: 'rgba(127, 139, 164, 0.36)',
  },
  /** User-created types — blue. */
  rowCustom: {
    backgroundColor: 'rgba(28, 108, 255, 0.10)',
    borderColor: 'rgba(28, 108, 255, 0.34)',
  },
  /** › and ☰ side-by-side at the top-right. */
  rowTrail: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
  },
  handleWrap: {
    flexShrink: 0,
  },
  handleHit: {
    padding: space[4],
    justifyContent: 'center',
    alignItems: 'center',
  },
  rowBody: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
    gap: space[6],
  },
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
  /** Same CC + tick chrome as SelectField sheet rows. */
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
  originChip: {
    alignSelf: 'flex-start',
    paddingHorizontal: space[8],
    paddingVertical: space[2],
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  originChipSystem: {
    backgroundColor: 'rgba(127, 139, 164, 0.18)',
    borderColor: 'rgba(127, 139, 164, 0.40)',
  },
  originChipCustom: {
    backgroundColor: colors.accentBlueSoft,
    borderColor: 'rgba(28, 108, 255, 0.40)',
  },
  originChipText: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    letterSpacing: 0.2,
    ...(Platform.OS === 'android' ? { includeFontPadding: false } : null),
  },
  originChipTextSystem: {
    color: colors.textMuted,
  },
  originChipTextCustom: {
    color: colors.primaryBright,
  },
  /** Target slot while dragging — visible “place here” outline. */
  dropIndicator: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primaryBright,
    borderRadius: radii.card,
    borderStyle: 'dashed',
    borderWidth: 2,
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
  modalCard: {
    marginHorizontal: space[20],
    marginTop: '30%',
    padding: space[16],
    borderRadius: radii.card,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    gap: space[10],
  },
  modalTitle: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xl,
    color: colors.textPrimary,
    marginBottom: space[4],
  },
  fieldLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.md,
    color: colors.textSecondary,
  },
  input: {
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.background,
    paddingHorizontal: space[14],
    paddingVertical: space[12],
    fontFamily: fonts.medium,
    fontSize: fontSize.base,
    color: colors.textPrimary,
  },
  inputDisabled: {
    opacity: 0.65,
  },
  systemNote: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textMuted,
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
  modalActions: {
    flexDirection: 'row',
    gap: space[10],
    marginTop: space[8],
  },
  modalBtn: {
    flex: 1,
  },
});
