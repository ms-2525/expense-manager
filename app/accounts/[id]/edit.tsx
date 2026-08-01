import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  DEFAULT_DATE_DISPLAY_FORMAT,
  type DateDisplayFormat,
} from '@/domain/dates';
import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  type AmountDisplayFormat,
} from '@/domain/money';
import {
  deleteAccount,
  getAccount,
  getAccountDeleteImpact,
  listAccountTypes,
  openAppDatabase,
  updateAccount,
  type Account,
  type AccountInput,
  type AccountTypeRow,
} from '@/storage/local';
import { getUserProfile } from '@/storage/local/profile';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { AccountForm } from '@/ui/components/AccountForm';
import { Screen } from '@/ui/components/Screen';
import {
  WarningDialog,
  type WarningDetail,
} from '@/ui/components/WarningDialog';
import { leaveAfterMutation } from '@/ui/navigation/leaveAfterMutation';
import {
  accountPathSegment,
  type StackPathSegment,
} from '@/ui/navigation/StackPathTitle';
import { useStackPathTitle } from '@/ui/navigation/useStackPathTitle';
import type { UnsavedLeaveGuardApi } from '@/ui/navigation/useUnsavedLeaveGuard';
import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';

type DeleteStep = 'impact' | 'final';

function formatCount(n: number, singular: string, plural: string): string {
  return `${n} ${n === 1 ? singular : plural}`;
}

export default function EditAccountScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { userId } = useDataMode();
  const [account, setAccount] = useState<Account | null>(null);
  const [accountTypes, setAccountTypes] = useState<AccountTypeRow[]>([]);
  const [currencySymbol, setCurrencySymbol] = useState('₹');
  const [dateDisplayFormat, setDateDisplayFormat] =
    useState<DateDisplayFormat>(DEFAULT_DATE_DISPLAY_FORMAT);
  const [amountDisplayFormat, setAmountDisplayFormat] =
    useState<AmountDisplayFormat>(DEFAULT_AMOUNT_DISPLAY_FORMAT);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteStep, setDeleteStep] = useState<DeleteStep | null>(null);
  const [deleteImpact, setDeleteImpact] = useState<{
    transactionCount: number;
    transferCount: number;
  } | null>(null);
  const [impactLoading, setImpactLoading] = useState(false);
  const leaveGuardRef = useRef<UnsavedLeaveGuardApi | null>(null);

  const pathSegments = useMemo((): StackPathSegment[] => {
    if (!account) return [{ label: 'Edit account' }];
    return [{ label: 'Accounts' }, accountPathSegment(account)];
  }, [account]);

  useStackPathTitle(pathSegments);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!userId || !id) {
        if (!cancelled) {
          setLoadError('Missing account or profile.');
          setLoading(false);
        }
        return;
      }
      try {
        const db = await openAppDatabase();
        const [row, profile, types] = await Promise.all([
          getAccount(db, userId, id),
          getUserProfile(db, userId),
          listAccountTypes(db, userId),
        ]);
        if (!cancelled) {
          if (!row) {
            setLoadError('Account not found.');
          } else {
            setAccount(row);
            setAccountTypes(types);
            if (profile) {
              setCurrencySymbol(profile.currencySymbol);
              setDateDisplayFormat(profile.dateDisplayFormat);
              setAmountDisplayFormat(profile.amountDisplayFormat);
            }
          }
          setLoading(false);
        }
      } catch (e) {
        if (!cancelled) {
          setLoadError(
            e instanceof Error ? e.message : 'Could not load account.',
          );
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId, id]);

  async function handleSubmit(input: AccountInput) {
    if (!userId || !id) {
      setError('Profile not ready. Restart the app and try again.');
      throw new Error('Profile not ready. Restart the app and try again.');
    }

    setSaving(true);
    setError(null);
    try {
      const db = await openAppDatabase();
      await updateAccount(db, userId, id, input);
    } catch (e) {
      const message =
        e instanceof Error ? e.message : 'Could not save account.';
      setError(message);
      setSaving(false);
      throw e instanceof Error ? e : new Error(message);
    }
  }

  /**
   * PRD §9.4 — two quantified warnings + urge Excel backup before cascade delete.
   */
  async function openDeleteWarning() {
    if (!account || !id || deleting || saving || impactLoading) return;

    setImpactLoading(true);
    setError(null);
    try {
      const db = await openAppDatabase();
      const impact = await getAccountDeleteImpact(db, id);
      setDeleteImpact(impact);
      setDeleteStep('impact');
    } catch (e) {
      setError(
        e instanceof Error ? e.message : 'Could not prepare delete warning.',
      );
    } finally {
      setImpactLoading(false);
    }
  }

  function closeDeleteWarning() {
    if (deleting) return;
    setDeleteStep(null);
  }

  const impactDetails = useMemo((): WarningDetail[] => {
    if (!account || !deleteImpact) return [];
    const nonTransfer = Math.max(
      0,
      deleteImpact.transactionCount - deleteImpact.transferCount,
    );
    return [
      { label: 'Account', value: account.name },
      {
        label: 'Total to delete',
        value: formatCount(
          deleteImpact.transactionCount,
          'transaction',
          'transactions',
        ),
      },
      {
        label: 'Transfers',
        value: formatCount(
          deleteImpact.transferCount,
          'transfer',
          'transfers',
        ),
      },
      {
        label: 'Income & expenses',
        value: formatCount(nonTransfer, 'transaction', 'transactions'),
      },
    ];
  }, [account, deleteImpact]);

  async function doDelete() {
    if (!userId || !id) {
      setError('Profile not ready. Restart the app and try again.');
      return;
    }

    setDeleting(true);
    setError(null);
    try {
      const db = await openAppDatabase();
      await deleteAccount(db, userId, id);
      leaveGuardRef.current?.allowLeaveOnce();
      leaveAfterMutation(() => router.back());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not delete account.');
      setDeleteStep(null);
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </Screen>
    );
  }

  if (loadError || !account) {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <View style={styles.centered}>
          <Text style={styles.error}>{loadError ?? 'Account not found.'}</Text>
        </View>
      </Screen>
    );
  }

  // Bottom inset owned by FormFooter so Cancel/Save sit centered in the shelf.
  return (
    <Screen edges={['left', 'right']} contentStyle={styles.body}>
      <AccountForm
        initial={account}
        accountTypes={accountTypes}
        submitLabel="Save"
        saving={saving}
        deleting={deleting || impactLoading}
        error={error}
        onClearError={() => setError(null)}
        currencySymbol={currencySymbol}
        dateDisplayFormat={dateDisplayFormat}
        amountDisplayFormat={amountDisplayFormat}
        onSubmit={handleSubmit}
        onCancel={() => router.back()}
        onDelete={() => void openDeleteWarning()}
        leaveGuardRef={leaveGuardRef}
      />

      <WarningDialog
        visible={deleteStep === 'impact'}
        tone="danger"
        title="Delete this account?"
        message="This permanently removes the account and every transaction that touches it (including both sides of transfers)."
        details={impactDetails}
        footnote="Export to Excel first if you need a backup. This cannot be undone."
        cancelLabel="Keep account"
        confirmLabel="Continue"
        confirmDestructive
        onCancel={closeDeleteWarning}
        onConfirm={() => setDeleteStep('final')}
      />

      <WarningDialog
        visible={deleteStep === 'final'}
        tone="danger"
        title="Final confirmation"
        message={
          deleteImpact
            ? `Really delete “${account.name}” and ${formatCount(
                deleteImpact.transactionCount,
                'transaction',
                'transactions',
              )}? This is permanent.`
            : `Really delete “${account.name}” and all related transactions? This is permanent.`
        }
        details={
          deleteImpact
            ? [
                {
                  label: 'Total to delete',
                  value: formatCount(
                    deleteImpact.transactionCount,
                    'transaction',
                    'transactions',
                  ),
                },
                {
                  label: 'Transfers',
                  value: formatCount(
                    deleteImpact.transferCount,
                    'transfer',
                    'transfers',
                  ),
                },
                {
                  label: 'Income & expenses',
                  value: formatCount(
                    Math.max(
                      0,
                      deleteImpact.transactionCount -
                        deleteImpact.transferCount,
                    ),
                    'transaction',
                    'transactions',
                  ),
                },
              ]
            : undefined
        }
        footnote="There is no undo."
        cancelLabel="Go back"
        confirmLabel="Delete forever"
        confirmDestructive
        loading={deleting}
        onCancel={closeDeleteWarning}
        onConfirm={() => void doDelete()}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {
    flex: 1,
    backgroundColor: colors.background,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space[20],
  },
  error: {
    fontFamily: fonts.medium,
    fontSize: fontSize.body,
    color: colors.moneyNegative,
    textAlign: 'center',
  },
});
