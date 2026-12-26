/**
 * Settings → Masters → Master scope (ticket 06 / PRD §12.8).
 * Five Global / Account-wise switches (categories & subcategories share one)
 * with conversion warnings.
 */

import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  MASTER_SCOPE_SWITCH_TYPES,
  type MasterScope,
  type MasterType,
} from '@/domain/masters';
import {
  countBudgetsForUser,
  masterScopeBudgetWarning,
} from '@/features/budget';
import {
  convertMasterScope,
  getMasterScopeMap,
  getScopeConversionPreview,
  openAppDatabase,
  userFacingErrorMessage,
} from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import {
  globalToAccountWiseWarning,
  accountWiseToGlobalWarning,
  MASTER_SCOPE_UI,
  MASTER_TYPE_LABELS,
} from '@/ui/presentation';
import { GradientSurface } from '@/ui/components/GradientSurface';
import { Screen } from '@/ui/components/Screen';
import { Toggle } from '@/ui/components/Toggle';
import { WarningDialog } from '@/ui/components/WarningDialog';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
import { useSoftRefreshLoading } from '@/ui/hooks/useSoftRefreshLoading';
import { listRefreshPaint } from '@/ui/presentation/listRefreshPaint';
import { colors, fonts, fontSize, layout, space, textStyles } from '@/ui/theme/tokens';

type PendingSwitch = {
  masterType: MasterType;
  target: MasterScope;
  title: string;
  message: string;
  footnote: string;
  details: { label: string; value: string }[];
};

export default function MasterScopeScreen() {
  const { userId } = useDataMode();
  const { showError, noticeDialog } = useNoticeDialog();
  const [scopes, setScopes] = useState<Record<MasterType, MasterScope> | null>(
    null,
  );
  const { loading, setLoading, beginSoftLoad, markSoftPainted } =
    useSoftRefreshLoading();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<PendingSwitch | null>(null);

  const load = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      setError('Profile not ready.');
      return;
    }
    beginSoftLoad('master-scope');
    try {
      const db = await openAppDatabase();
      const map = await getMasterScopeMap(db, userId);
      setScopes(map);
      setError(null);
      markSoftPainted('master-scope');
    } catch (e) {
      setError(
        e instanceof Error ? e.message : 'Could not load master scopes.',
      );
    } finally {
      setLoading(false);
    }
  }, [userId, beginSoftLoad, markSoftPainted, setLoading]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  async function requestSwitch(masterType: MasterType, nextAccountWise: boolean) {
    if (!userId || !scopes || busy) return;
    const target: MasterScope = nextAccountWise ? 'account_wise' : 'global';
    if (scopes[masterType] === target) return;

    try {
      const db = await openAppDatabase();
      const preview = await getScopeConversionPreview(db, userId, masterType);
      const budgetCount =
        masterType === 'category'
          ? await countBudgetsForUser(db, userId)
          : 0;
      const budgetNote =
        budgetCount > 0 ? masterScopeBudgetWarning(budgetCount) : null;
      const label = MASTER_TYPE_LABELS[masterType];
      if (target === 'account_wise') {
        const w = globalToAccountWiseWarning({
          typeLabel: label,
          accountCount: preview.accountCount,
          masterCount: preview.masterCount,
        });
        const isCategoryFamily =
          preview.categoryCount != null && preview.subcategoryCount != null;
        setPending({
          masterType,
          target,
          title: w.title,
          message: w.message,
          footnote: budgetNote
            ? `${w.footnote} ${budgetNote.footnote}`
            : w.footnote,
          details: [
            ...(isCategoryFamily
              ? [
                  { label: 'Accounts', value: String(preview.accountCount) },
                  {
                    label: 'Categories to clone',
                    value: String(preview.categoryCount),
                  },
                  {
                    label: 'Subcategories to clone',
                    value: String(preview.subcategoryCount),
                  },
                ]
              : [
                  { label: 'Accounts', value: String(preview.accountCount) },
                  {
                    label: 'Items to clone',
                    value: String(preview.masterCount),
                  },
                ]),
            ...(budgetNote
              ? [{ label: budgetNote.label, value: budgetNote.value }]
              : []),
          ],
        });
      } else {
        const w = accountWiseToGlobalWarning({
          typeLabel: label,
          masterCount: preview.masterCount,
          uniqueCount: preview.uniqueCount,
        });
        const isCategoryFamily =
          preview.categoryCount != null &&
          preview.subcategoryCount != null &&
          preview.categoryUniqueCount != null &&
          preview.subcategoryUniqueCount != null;
        setPending({
          masterType,
          target,
          title: w.title,
          message: w.message,
          footnote: budgetNote
            ? `${w.footnote} ${budgetNote.footnote}`
            : w.footnote,
          details: [
            ...(isCategoryFamily
              ? [
                  {
                    label: 'Categories across accounts',
                    value: String(preview.categoryCount),
                  },
                  {
                    label: 'Unique categories after merge',
                    value: String(preview.categoryUniqueCount),
                  },
                  {
                    label: 'Subcategories across accounts',
                    value: String(preview.subcategoryCount),
                  },
                  {
                    label: 'Unique subcategories after merge',
                    value: String(preview.subcategoryUniqueCount),
                  },
                ]
              : [
                  {
                    label: 'Across all accounts',
                    value: String(preview.masterCount),
                  },
                  {
                    label: 'Unique after merge',
                    value: String(preview.uniqueCount),
                  },
                ]),
            ...(budgetNote
              ? [{ label: budgetNote.label, value: budgetNote.value }]
              : []),
          ],
        });
      }
    } catch (e) {
      showError(
        'Could not prepare switch',
        e,
        userFacingErrorMessage(e, 'Could not prepare scope change.'),
      );
    }
  }

  async function confirmSwitch() {
    if (!userId || !pending) return;
    setBusy(true);
    try {
      const db = await openAppDatabase();
      await convertMasterScope(
        db,
        userId,
        pending.masterType,
        pending.target,
      );
      setPending(null);
      await load();
    } catch (e) {
      setPending(null);
      showError(
        'Conversion failed',
        e,
        userFacingErrorMessage(
          e,
          'Scope conversion failed. No partial changes should remain.',
        ),
      );
      await load();
    } finally {
      setBusy(false);
    }
  }

  const paint = listRefreshPaint({
    loading,
    error,
    rowCount: scopes ? 1 : 0,
  });

  if (paint === 'loading') {
    return (
      <Screen>
        <View style={styles.center}>
          <LoadingSpinner />
        </View>
      </Screen>
    );
  }

  if (paint === 'error' || !scopes) {
    return (
      <Screen>
        <View style={styles.center}>
          <LoadErrorState
            title="Could not load master scope"
            body={error ?? 'Could not load master scopes.'}
            onRetry={() => void load()}
          />
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.intro}>
          Global shares one list across all accounts. Account-wise gives each
          account its own list. Switching rewrites masters and re-points
          transactions where needed.
        </Text>
        {error ? <Text style={styles.error}>{error}</Text> : null}

        <GradientSurface variant="surface" style={styles.card}>
          {MASTER_SCOPE_SWITCH_TYPES.map((type, index) => {
            // Category switch covers subcategory (always kept in sync).
            const isAccountWise = scopes[type] === 'account_wise';
            return (
              <View key={type}>
                {index > 0 ? <View style={styles.divider} /> : null}
                <View
                  style={[
                    styles.row,
                    isAccountWise && styles.rowAccountWise,
                  ]}
                >
                  <View style={styles.rowText}>
                    <Text style={styles.rowTitle}>
                      {MASTER_TYPE_LABELS[type]}
                    </Text>
                    <Text
                      style={[
                        styles.rowDetail,
                        isAccountWise
                          ? styles.rowDetailAccountWise
                          : styles.rowDetailGlobal,
                      ]}
                    >
                      {isAccountWise
                        ? MASTER_SCOPE_UI.accountWise
                        : MASTER_SCOPE_UI.global}
                    </Text>
                  </View>
                  <Toggle
                    value={isAccountWise}
                    disabled={busy}
                    onValueChange={(on) => {
                      void requestSwitch(type, on);
                    }}
                  />
                </View>
              </View>
            );
          })}
        </GradientSurface>

        <Text style={styles.footnote}>
          Toggle on = Account-wise. Off = Global. You will confirm before any
          conversion runs.
        </Text>
      </ScrollView>

      <WarningDialog
        visible={pending != null}
        title={pending?.title ?? ''}
        message={pending?.message ?? ''}
        details={pending?.details}
        footnote={pending?.footnote}
        tone="warning"
        loading={busy}
        cancelLabel="Cancel"
        confirmLabel="Switch scope"
        confirmDestructive={false}
        onCancel={() => {
          if (!busy) setPending(null);
        }}
        onConfirm={confirmSwitch}
      />
      {noticeDialog}
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    paddingBottom: layout.screenBottomPadding,
  },
  intro: {
    ...textStyles.subtext,
    lineHeight: 20,
    marginBottom: space[16],
  },
  error: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.moneyNegative,
    marginBottom: space[8],
  },
  card: {
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[12],
    paddingVertical: space[14],
    paddingHorizontal: space[14],
  },
  /** Same orange wash as Display format selected rows (date & time format). */
  rowAccountWise: {
    backgroundColor: colors.accentOrangeSoft,
  },
  rowText: {
    flex: 1,
    minWidth: 0,
  },
  rowTitle: {
    ...textStyles.titleAboveSubtext,
  },
  rowDetail: {
    ...textStyles.subtext,
    marginTop: 2,
  },
  rowDetailGlobal: {
    color: colors.primaryInk,
  },
  rowDetailAccountWise: {
    color: colors.accentOrange,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.strokeStrong,
  },
  footnote: {
    ...textStyles.subtext,
    marginTop: space[16],
    lineHeight: 18,
  },
});
