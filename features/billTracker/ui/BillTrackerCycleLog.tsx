/**
 * Tracker cycle log — statement amount, payment subcards, Fully paid toggle.
 */

import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  todayIsoLocal,
  type DateDisplayFormat,
} from '@/domain/dates';
import {
  minorToAmountInput,
  parseAmountToMinor,
  type AmountDisplayFormat,
} from '@/domain/money';
import { DaysPill } from '@/ui/cards/DaysPill';
import { AmountField } from '@/ui/components/AmountField';
import { AppHeader } from '@/ui/components/AppHeader';
import { AppPressable } from '@/ui/components/AppPressable';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { DateField } from '@/ui/components/DateField';
import { EmptyState } from '@/ui/components/EmptyState';
import { FormFooter } from '@/ui/components/formFooterStyles';
import {
  createExclusiveActionLock,
  runExclusiveAction,
} from '@/ui/components/exclusiveActionLock';
import { GradientSurface } from '@/ui/components/GradientSurface';
import { GroupAddRing } from '@/ui/components/GroupAddRing';
import { groupCardBoxStyles } from '@/ui/components/groupCardBox';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { Screen } from '@/ui/components/Screen';
import { selectSheetStyles } from '@/ui/components/selectSheetStyles';
import { Subtext, TitleAboveSubtext } from '@/ui/components/Subtext';
import { Toggle } from '@/ui/components/Toggle';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import { WarningDialog } from '@/ui/components/WarningDialog';
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
import { listRefreshPaint } from '@/ui/presentation/listRefreshPaint';
import {
  colors,
  fonts,
  fontSize,
  layout,
  moneyFlow,
  radii,
  space,
} from '@/ui/theme/tokens';

import {
  cycleStatementInputFromMinor,
  cycleStatementMinorFromInput,
  fullyPaidTickHint,
  trackerCyclePaidFacts,
  type BillTrackerPayment,
} from '../domain';
import {
  billTrackerCycleLogTitle,
  fullyPaidHeaderParts,
} from './cycleLogCopy';
import { fullyPaidViaA11y, fullyPaidViaPills } from './paidViaPaint';
import { billTrackerPaymentRowCopy } from './paymentRowCopy';
import { useBillTrackerCycle } from './useBillTrackerCycle';

type PayDraft = {
  id: string | null;
  amount: string;
  paidOnIso: string;
};

export function BillTrackerCycleLog() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    trackerId: string;
    closeIso: string;
  }>();
  const trackerId =
    typeof params.trackerId === 'string' ? params.trackerId : undefined;
  const closeIso =
    typeof params.closeIso === 'string' ? params.closeIso : undefined;
  const page = useBillTrackerCycle(trackerId, closeIso);
  const { cycle } = page;
  const { showError, noticeDialog } = useNoticeDialog();
  const [statement, setStatement] = useState('');
  const [payDraft, setPayDraft] = useState<PayDraft | null>(null);
  const [confirmDeletePay, setConfirmDeletePay] = useState(false);
  const [busy, setBusy] = useState(false);
  const actionLockRef = useRef(createExclusiveActionLock());
  const amountFormat = page.amountDisplayFormat;

  useEffect(() => {
    setStatement(
      cycleStatementInputFromMinor(
        cycle?.statementAmountMinor ?? null,
        amountFormat,
      ),
    );
  }, [cycle, amountFormat]);

  const facts = cycle ? trackerCyclePaidFacts(cycle) : null;

  async function persistStatement(text: string) {
    await runExclusiveAction(actionLockRef.current, async () => {
    if (!cycle) return;
    let minor: number | null = null;
    try {
      minor = cycleStatementMinorFromInput(text, amountFormat);
    } catch (e) {
      showError('Could not save statement amount', e);
      setStatement(
        cycleStatementInputFromMinor(cycle.statementAmountMinor, amountFormat),
      );
      return;
    }
    setBusy(true);
    try {
      await page.saveStatementAmount(minor);
    } catch (e) {
      showError('Could not save statement amount', e);
      setStatement(
        cycleStatementInputFromMinor(cycle.statementAmountMinor, amountFormat),
      );
    } finally {
      setBusy(false);
    }
    });
  }

  async function togglePaid(next: boolean) {
    await runExclusiveAction(actionLockRef.current, async () => {
    setBusy(true);
    try {
      await page.setPaidTick(next);
    } catch (e) {
      showError('Could not update paid status', e);
    } finally {
      setBusy(false);
    }
    });
  }

  async function savePayment() {
    await runExclusiveAction(actionLockRef.current, async () => {
    if (!payDraft) return;
    setBusy(true);
    try {
      const minor = parseAmountToMinor(payDraft.amount, amountFormat);
      await page.savePayment({
        id: payDraft.id,
        amountMinor: minor,
        paidOnIso: payDraft.paidOnIso,
      });
      setPayDraft(null);
    } catch (e) {
      showError('Could not save payment', e);
    } finally {
      setBusy(false);
    }
    });
  }

  async function removePayment(paymentId: string) {
    await runExclusiveAction(actionLockRef.current, async () => {
    setBusy(true);
    try {
      await page.removePayment(paymentId);
      setConfirmDeletePay(false);
      setPayDraft(null);
    } catch (e) {
      showError('Could not delete payment', e);
    } finally {
      setBusy(false);
    }
    });
  }

  const title = billTrackerCycleLogTitle(
    cycle?.periodStartIso,
    cycle?.periodEndIso ?? closeIso,
    page.dateDisplayFormat,
  );

  const paint = listRefreshPaint({
    loading: page.loading && !cycle,
    error: page.error,
    rowCount: cycle ? 1 : 0,
  });

  if (paint === 'loading' || (!cycle && !page.error && !page.notFound)) {
    return (
      <Screen>
        <AppHeader title={title} onBack={() => router.back()} />
        <View style={styles.centered}>
          <LoadingSpinner />
        </View>
      </Screen>
    );
  }

  if (paint === 'error') {
    return (
      <Screen>
        <AppHeader title={title} onBack={() => router.back()} />
        <View style={styles.pad}>
          <LoadErrorState
            title="Could not load statement"
            body={page.error ?? 'Could not load statement.'}
            onRetry={page.reload}
          />
        </View>
      </Screen>
    );
  }

  if (page.notFound || !cycle) {
    return (
      <Screen>
        <AppHeader title={title} onBack={() => router.back()} />
        <View style={styles.pad}>
          <EmptyState
            icon="card-outline"
            title="Statement not found"
            body="This cycle is not on this phone."
            actionLabel="Back"
            onAction={() => router.back()}
          />
        </View>
      </Screen>
    );
  }

  const mathsCovers = facts?.mathsCovers ?? false;
  const paid = facts?.paid ?? false;
  const paidVia = facts?.via ?? 'unpaid';
  const viaPills = fullyPaidViaPills(paidVia);
  const viaA11y = fullyPaidViaA11y(paidVia);
  const fullyPaidHeading = fullyPaidHeaderParts(
    cycle.paidTicked,
    cycle.paidTickedOnIso,
    page.dateDisplayFormat,
  );

  return (
    <Screen canvasTint={paid ? moneyFlow.income.screenTint : undefined}>
      <AppHeader title={title} onBack={() => router.back()} />
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        overScrollMode="never"
      >
        {page.error ? <Text style={styles.refreshError}>{page.error}</Text> : null}
        <View style={groupCardBoxStyles.box}>
          <AmountField
            label="Statement amount"
            value={statement}
            amountDisplayFormat={amountFormat}
            currencySymbol={page.currencySymbol}
            emptyDisplay="—"
            editable={!busy}
            compact
            clearable
            onChangeValue={(next) => {
              setStatement(next);
              void persistStatement(next);
            }}
          />
        </View>

        <View style={groupCardBoxStyles.box}>
          <View style={groupCardBoxStyles.header}>
            <TitleAboveSubtext style={groupCardBoxStyles.headerTitle}>
              Payments
            </TitleAboveSubtext>
            <GroupAddRing
              size="compact"
              accessibilityLabel="Add payment"
              disabled={busy}
              onPress={() =>
                setPayDraft({
                  id: null,
                  amount: '',
                  paidOnIso: todayIsoLocal(),
                })
              }
            />
          </View>
          {cycle.payments.length === 0 ? (
            <Subtext>No payments yet. Tap + to add one.</Subtext>
          ) : (
            cycle.payments.map((p) => (
              <PaymentSubcard
                key={p.id}
                payment={p}
                currencySymbol={page.currencySymbol}
                dateDisplayFormat={page.dateDisplayFormat}
                amountDisplayFormat={amountFormat}
                disabled={busy}
                onPress={() =>
                  setPayDraft({
                    id: p.id,
                    amount: minorToAmountInput(p.amountMinor, amountFormat),
                    paidOnIso: p.paidOnIso,
                  })
                }
              />
            ))
          )}
        </View>

        <View style={groupCardBoxStyles.box}>
          <View style={groupCardBoxStyles.header}>
            <TitleAboveSubtext
              style={groupCardBoxStyles.headerTitle}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.7}
            >
              {fullyPaidHeading.label}
              {fullyPaidHeading.date ? (
                <Text style={styles.fullyPaidDate}>
                  {` - ${fullyPaidHeading.date}`}
                </Text>
              ) : null}
            </TitleAboveSubtext>
            <Toggle
              value={cycle.paidTicked}
              onValueChange={(v) => void togglePaid(v)}
              disabled={busy}
            />
          </View>
          {viaPills.length > 0 ? (
            <View
              style={styles.viaRow}
              accessible
              accessibilityRole="text"
              accessibilityLabel={viaA11y}
            >
              {viaPills.map((pill) => (
                <DaysPill
                  key={pill.label}
                  label={pill.label}
                  tone="ok"
                  style={styles.viaPill}
                />
              ))}
            </View>
          ) : null}
          <Subtext>
            {fullyPaidTickHint({
              mathsCovers,
              ticked: cycle.paidTicked,
              statementBlank: cycle.statementAmountMinor == null,
            })}
          </Subtext>
        </View>
      </ScrollView>
      <CenteredOverlay
        visible={payDraft != null}
        onDismiss={() => {
          setConfirmDeletePay(false);
          setPayDraft(null);
        }}
        bodyStyle={selectSheetStyles.sheet}
        footer={
          payDraft ? (
            <FormFooter
              safeArea={false}
              onCancel={() => {
                setConfirmDeletePay(false);
                setPayDraft(null);
              }}
              onDelete={
                payDraft.id ? () => setConfirmDeletePay(true) : undefined
              }
              onSave={savePayment}
              saving={busy}
              saveLabel="Save"
            />
          ) : null
        }
      >
        {payDraft ? (
          <>
            <Text style={selectSheetStyles.sheetTitle}>
              {payDraft.id ? 'Edit payment' : 'Add payment'}
            </Text>
            <AmountField
              label="Amount"
              required
              value={payDraft.amount}
              amountDisplayFormat={amountFormat}
              currencySymbol={page.currencySymbol}
              editable={!busy}
              onChangeValue={(amount) =>
                setPayDraft((d) => (d ? { ...d, amount } : d))
              }
            />
            <DateField
              label="Paid on"
              required
              valueIso={payDraft.paidOnIso}
              dateDisplayFormat={page.dateDisplayFormat}
              editable={!busy}
              onChangeIso={(paidOnIso) =>
                setPayDraft((d) => (d ? { ...d, paidOnIso } : d))
              }
            />
          </>
        ) : null}
      </CenteredOverlay>
      <WarningDialog
        visible={confirmDeletePay && payDraft?.id != null}
        mode="confirm"
        tone="danger"
        title="Delete this payment?"
        message="This removes the payment from this statement."
        cancelLabel="Keep payment"
        confirmLabel="Delete"
        confirmDestructive
        loading={busy}
        onCancel={() => setConfirmDeletePay(false)}
        onConfirm={() => {
          if (!payDraft?.id) return;
          return removePayment(payDraft.id);
        }}
      />
      {noticeDialog}
    </Screen>
  );
}

function PaymentSubcard({
  payment,
  currencySymbol,
  dateDisplayFormat,
  amountDisplayFormat,
  disabled,
  onPress,
}: {
  payment: BillTrackerPayment;
  currencySymbol: string;
  dateDisplayFormat: DateDisplayFormat;
  amountDisplayFormat: AmountDisplayFormat;
  disabled: boolean;
  onPress: () => void;
}) {
  const copy = billTrackerPaymentRowCopy(
    payment.paidOnIso,
    payment.amountMinor,
    currencySymbol,
    dateDisplayFormat,
    amountDisplayFormat,
  );
  return (
    <AppPressable
      accessibilityRole="button"
      accessibilityLabel={copy.accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
    >
      <GradientSurface
        variant="custom"
        borderRadius={radii.md}
        style={groupCardBoxStyles.inner}
      >
        <View style={styles.payLine}>
          <Text style={[styles.payText, styles.payDate]} numberOfLines={1}>
            {copy.date}
          </Text>
          <Text style={[styles.payText, styles.payAmt]}>{copy.amount}</Text>
        </View>
      </GradientSurface>
    </AppPressable>
  );
}

const styles = StyleSheet.create({
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  pad: { flex: 1, paddingTop: space[24] },
  scroll: { gap: space[12], paddingBottom: layout.screenBottomPadding },
  refreshError: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.moneyNegative,
    marginBottom: space[8],
  },
  /** Last-txn purple on the tick date only; size follows the heading. */
  fullyPaidDate: {
    color: colors.accentPurple,
  },
  viaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: space[8],
  },
  viaPill: {
    marginTop: 0,
  },
  payLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[10],
  },
  /** Date and amount share size/weight; date stays purple last-txn hue. */
  payText: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
  },
  payDate: {
    color: colors.accentPurple,
    textAlign: 'left',
    flex: 1,
    minWidth: 0,
  },
  payAmt: {
    flexShrink: 0,
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
});
