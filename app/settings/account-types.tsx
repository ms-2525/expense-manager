/**
 * Manage account types — Settings → Accounts → Account types (PRD §12.9 / §28.11).
 * A→Z / Z→A one-shot + drag reorder; create / rename / delete non-system.
 */

import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import DraggableFlatList, {
  type RenderItemParams,
  ScaleDecorator,
} from 'react-native-draggable-flatlist';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import {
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
import { Screen } from '@/ui/components/Screen';
import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

type EditorState =
  | { mode: 'create' }
  | { mode: 'edit'; type: AccountTypeRow }
  | null;

export default function AccountTypesScreen() {
  const { userId } = useDataMode();
  const [types, setTypes] = useState<AccountTypeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editor, setEditor] = useState<EditorState>(null);
  const [editName, setEditName] = useState('');
  const [editIsCard, setEditIsCard] = useState(false);

  const load = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      setError('Profile not ready.');
      return;
    }
    try {
      const db = await openAppDatabase();
      const rows = await listAccountTypes(db, userId);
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

  async function runAz(direction: 'asc' | 'desc') {
    if (!userId || busy) return;
    setBusy(true);
    setError(null);
    try {
      const db = await openAppDatabase();
      const next = await sortAccountTypesAlphabetically(db, userId, direction);
      setTypes(next);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not sort.');
    } finally {
      setBusy(false);
    }
  }

  async function onDragEnd(data: AccountTypeRow[]) {
    if (!userId) return;
    setTypes(data);
    try {
      const db = await openAppDatabase();
      await reorderAccountTypes(
        db,
        userId,
        data.map((t) => t.name),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save order.');
      void load();
    }
  }

  function openCreate() {
    setEditName('');
    setEditIsCard(false);
    setEditor({ mode: 'create' });
  }

  function openEdit(type: AccountTypeRow) {
    setEditName(type.name);
    setEditIsCard(type.isCreditCard);
    setEditor({ mode: 'edit', type });
  }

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

  function confirmDelete(type: AccountTypeRow) {
    if (type.isSystem) return;
    Alert.alert(
      'Delete type?',
      `Accounts using “${type.name}” will get a blank type. Card fields clear if they no longer apply.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => void doDelete(type.name),
        },
      ],
    );
  }

  async function doDelete(name: string) {
    if (!userId) return;
    setBusy(true);
    setError(null);
    try {
      const db = await openAppDatabase();
      await deleteAccountType(db, userId, name);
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

  const renderItem = ({
    item,
    drag,
    isActive,
  }: RenderItemParams<AccountTypeRow>) => (
    <ScaleDecorator>
      <Pressable
        onLongPress={drag}
        disabled={isActive || busy}
        onPress={() => openEdit(item)}
        style={[styles.row, isActive && styles.rowActive]}
        accessibilityRole="button"
        accessibilityLabel={`${item.name}${item.isCreditCard ? ', credit card' : ''}`}
        accessibilityHint="Tap to edit. Long press to reorder."
      >
        <Ionicons
          name="menu"
          size={20}
          color={colors.textMuted}
          style={styles.handle}
        />
        <View style={styles.rowBody}>
          <Text style={styles.rowTitle}>{item.name}</Text>
          <Text style={styles.rowMeta}>
            {item.isSystem ? 'System' : 'Custom'}
            {item.isCreditCard ? ' · Card' : ''}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
      </Pressable>
    </ScaleDecorator>
  );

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
    <GestureHandlerRootView style={styles.flex}>
      <Screen edges={['left', 'right', 'bottom']} contentStyle={styles.body}>
        <View style={styles.toolbar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Sort A to Z"
            onPress={() => void runAz('asc')}
            disabled={busy}
            style={({ pressed }) => [
              styles.toolBtn,
              pressed && styles.toolBtnPressed,
            ]}
          >
            <Text style={styles.toolBtnLabel}>A→Z</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Sort Z to A"
            onPress={() => void runAz('desc')}
            disabled={busy}
            style={({ pressed }) => [
              styles.toolBtn,
              pressed && styles.toolBtnPressed,
            ]}
          >
            <Text style={styles.toolBtnLabel}>Z→A</Text>
          </Pressable>
          <View style={styles.toolbarSpacer} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add account type"
            onPress={openCreate}
            disabled={busy}
            style={({ pressed }) => [
              styles.addBtn,
              pressed && styles.toolBtnPressed,
            ]}
          >
            <Ionicons name="add" size={22} color={colors.textPrimary} />
          </Pressable>
        </View>

        <Text style={styles.hint}>
          Long-press a row to drag. Order here is used by every type picker.
        </Text>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <DraggableFlatList
          data={types}
          keyExtractor={(item) => item.name}
          onDragEnd={({ data }) => void onDragEnd(data)}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          containerStyle={styles.flex}
        />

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
                !busy &&
                !(editor?.mode === 'edit' && editor.type.isSystem)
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
              <Switch
                value={editIsCard}
                onValueChange={setEditIsCard}
                disabled={busy}
                trackColor={{
                  false: colors.strokeStrong,
                  true: colors.primary,
                }}
              />
            </View>
            <Text style={styles.switchHint}>
              When on: outstanding balance + card fields on accounts of this
              type.
            </Text>
            <View style={styles.modalActions}>
              {editor?.mode === 'edit' && !editor.type.isSystem ? (
                <Button
                  label="Delete"
                  variant="danger"
                  onPress={() => confirmDelete(editor.type)}
                  disabled={busy}
                  style={styles.modalBtn}
                />
              ) : (
                <Button
                  label="Cancel"
                  variant="danger"
                  onPress={() => setEditor(null)}
                  disabled={busy}
                  style={styles.modalBtn}
                />
              )}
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
      </Screen>
    </GestureHandlerRootView>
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
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    marginBottom: space[8],
  },
  toolBtn: {
    paddingVertical: space[8],
    paddingHorizontal: space[14],
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
  },
  toolBtnPressed: { opacity: 0.85 },
  toolBtnLabel: {
    fontFamily: fonts.bold,
    fontSize: fontSize.md,
    color: colors.textSoft,
  },
  toolbarSpacer: { flex: 1 },
  addBtn: {
    width: space[40],
    height: space[40],
    borderRadius: radii.md,
    backgroundColor: colors.primarySoft,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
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
    gap: space[8],
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[10],
    paddingVertical: space[14],
    paddingHorizontal: space[12],
    borderRadius: radii.card,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    marginBottom: space[8],
  },
  rowActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  handle: { marginRight: space[2] },
  rowBody: { flex: 1, minWidth: 0 },
  rowTitle: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.lg,
    color: colors.textPrimary,
  },
  rowMeta: {
    marginTop: space[2],
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  modalCard: {
    marginHorizontal: space[20],
    marginTop: '25%',
    borderRadius: radii.card,
    backgroundColor: colors.backgroundElevated,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    padding: space[16],
  },
  modalTitle: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xl,
    color: colors.textPrimary,
    marginBottom: space[14],
  },
  fieldLabel: {
    fontFamily: fonts.bold,
    fontSize: fontSize['2xs'],
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: colors.textMuted,
    marginBottom: space[8],
  },
  input: {
    height: space[48],
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.surface,
    paddingHorizontal: space[14],
    fontFamily: fonts.medium,
    fontSize: fontSize.body,
    color: colors.textPrimary,
    marginBottom: space[8],
  },
  inputDisabled: {
    opacity: 0.7,
  },
  systemNote: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    marginBottom: space[12],
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: space[8],
    marginBottom: space[4],
  },
  switchLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.base,
    color: colors.textSoft,
    flex: 1,
  },
  switchHint: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    marginBottom: space[16],
  },
  modalActions: {
    flexDirection: 'row',
    gap: space[12],
  },
  modalBtn: {
    flex: 1,
  },
});
