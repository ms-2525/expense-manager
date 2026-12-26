/**
 * SMS mappings — live list + editor (Settings → Intelligence, Android).
 * The live list is what the next SMS Add uses; match rules live in the
 * ticket-01 engine and the feature store.
 */

import { useFocusEffect, useNavigation, useRouter, type Href } from 'expo-router';
import { useCallback, useLayoutEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { openAppDatabase } from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { AppPressable } from '@/ui/components/AppPressable';
import {
  HeaderIconButton,
  stackHeaderActionsStyle,
} from '@/ui/components/AppHeader';
import { EmptyState } from '@/ui/components/EmptyState';
import { GradientSurface } from '@/ui/components/GradientSurface';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import { Screen } from '@/ui/components/Screen';
import { WarningDialog } from '@/ui/components/WarningDialog';
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
import { useSoftRefreshLoading } from '@/ui/hooks/useSoftRefreshLoading';
import { useTransactionFormMasters } from '@/ui/hooks/useTransactionFormMasters';
import { pushSettingsScreen } from '@/ui/navigation/settingsNavigation';
import { listRefreshPaint } from '@/ui/presentation/listRefreshPaint';
import { layout, radii, space } from '@/ui/theme/tokens';

import type { SmsMapping } from '../domain';
import { SMS_MAPPINGS_SUGGESTIONS_PATH } from '../routes';
import {
  createSmsMapping,
  deleteSmsMapping,
  listSmsMappings,
  updateSmsMapping,
} from '../storage/store';
import {
  SmsMappingEditorSheet,
  type SmsMappingDraft,
} from './SmsMappingEditorSheet';
import { SmsMappingListRow } from './SmsMappingListRow';

export function SmsMappingsScreen() {
  const navigation = useNavigation();
  const router = useRouter();
  const { userId } = useDataMode();
  const notice = useNoticeDialog();
  const { categories, subcategories, payees } = useTransactionFormMasters();

  const [rows, setRows] = useState<SmsMapping[]>([]);
  const { loading, setLoading, beginSoftLoad, markSoftPainted } =
    useSoftRefreshLoading();
  const [error, setError] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<SmsMapping | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<SmsMapping | null>(null);

  const load = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      setError('Profile not ready. Restart the app and try again.');
      return;
    }
    beginSoftLoad('sms-mappings');
    setError(null);
    try {
      const db = await openAppDatabase();
      setRows(await listSmsMappings(db, userId));
      markSoftPainted('sms-mappings');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load mappings.');
    } finally {
      setLoading(false);
    }
  }, [userId, beginSoftLoad, markSoftPainted, setLoading]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <View style={stackHeaderActionsStyle.row}>
          <HeaderIconButton
            icon="sparkles-outline"
            accessibilityLabel="SMS suggestions"
            onPress={() =>
              pushSettingsScreen(router, SMS_MAPPINGS_SUGGESTIONS_PATH as Href)
            }
          />
          <HeaderIconButton
            icon="add-outline"
            accessibilityLabel="Add mapping"
            onPress={() => {
              setEditing(null);
              setEditorOpen(true);
            }}
          />
        </View>
      ),
    });
  }, [navigation, router]);

  const paint = listRefreshPaint({
    loading,
    error,
    rowCount: rows.length,
  });

  const categoryNameById = new Map(
    categories.map((category) => [category.id, category.name]),
  );
  const subcategoryNameById = new Map(
    subcategories.map((subcategory) => [subcategory.id, subcategory.name]),
  );
  const payeeNameById = new Map(payees.map((payee) => [payee.id, payee.name]));

  async function handleSave(draft: SmsMappingDraft) {
    if (!userId) throw new Error('Profile not ready.');
    setSaving(true);
    try {
      const db = await openAppDatabase();
      if (editing) {
        await updateSmsMapping(db, userId, editing.id, draft);
      } else {
        await createSmsMapping(db, userId, draft);
      }
      setEditorOpen(false);
      setEditing(null);
      await load();
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!userId || !deleteTarget) return;
    setSaving(true);
    try {
      const db = await openAppDatabase();
      await deleteSmsMapping(db, userId, deleteTarget.id);
      setDeleteTarget(null);
      setEditorOpen(false);
      setEditing(null);
      await load();
    } catch (e) {
      notice.showNotice(
        'Could not delete',
        e instanceof Error ? e.message : 'Could not delete this mapping.',
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen edges={['left', 'right', 'bottom']}>
      {paint === 'loading' ? (
        <View style={styles.centered}>
          <LoadingSpinner />
        </View>
      ) : paint === 'error' ? (
        <View style={styles.centered}>
          <LoadErrorState
            title="Could not load mappings"
            body={error ?? 'Could not load mappings.'}
            onRetry={() => void load()}
          />
        </View>
      ) : paint === 'empty' ? (
        <EmptyState
          icon="git-compare-outline"
          title="No mappings yet"
          body="Tap + to add one, or the sparkle to analyse SMS you already saved as transactions."
        />
      ) : (
        <>
          {error ? (
            <LoadErrorState
              title="Could not load mappings"
              body={error}
              onRetry={() => void load()}
            />
          ) : null}
          <ScrollView
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
          >
            {rows.map((row) => (
              <AppPressable
                key={row.id}
                onPress={() => {
                  setEditing(row);
                  setEditorOpen(true);
                }}
                accessibilityRole="button"
                accessibilityLabel="Edit mapping"
              >
                <GradientSurface
                  variant="custom"
                  borderRadius={radii.md}
                  style={styles.card}
                >
                  <SmsMappingListRow
                    mapping={row}
                    categoryName={
                      row.categoryId
                        ? (categoryNameById.get(row.categoryId) ?? '')
                        : ''
                    }
                    subcategoryName={
                      row.subcategoryId
                        ? (subcategoryNameById.get(row.subcategoryId) ?? '')
                        : ''
                    }
                    payeeName={
                      row.payeeId
                        ? (payeeNameById.get(row.payeeId) ?? '')
                        : ''
                    }
                  />
                </GradientSurface>
              </AppPressable>
            ))}
          </ScrollView>
        </>
      )}

      <SmsMappingEditorSheet
        visible={editorOpen}
        editing={editing}
        categories={categories}
        subcategories={subcategories}
        payees={payees}
        saving={saving}
        onDismiss={() => {
          if (saving) return;
          setEditorOpen(false);
          setEditing(null);
        }}
        onSave={handleSave}
        onDelete={
          editing
            ? () => {
                setDeleteTarget(editing);
              }
            : undefined
        }
      />

      <WarningDialog
        visible={deleteTarget != null}
        title="Delete this mapping?"
        message="The next matching SMS will no longer fill these fields."
        confirmLabel="Delete mapping"
        cancelLabel="Keep mapping"
        confirmDestructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
      {notice.noticeDialog}
    </Screen>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    gap: space[10],
    paddingBottom: layout.screenBottomPadding,
  },
  card: {
    paddingVertical: space[10],
    paddingHorizontal: space[10],
  },
});
