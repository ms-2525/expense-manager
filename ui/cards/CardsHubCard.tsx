import { type ReactElement, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppPressable } from '@/ui/components/AppPressable';

import {
  isSettledForStatus,
  type CreditCardHubFields,
  type CreditCardStatusResult,
  type CycleShellColor,
  type HubLastStatus,
} from '@/domain/creditCardStatus';
import type { AmountDisplayFormat } from '@/domain/money';
import { formatMoneyMinor } from '@/domain/money';
import type { DateDisplayFormat } from '@/domain/dates';
import { MoneyText } from '@/ui/components/MoneyText';
import { resolveAccountEmoji } from '@/ui/components/EmojiIcon';
import {
  colors,
  fonts,
  fontSize,
  iconSize,
  radii,
  space,
} from '@/ui/theme/tokens';

import { CardsColumnStrip } from './CardsColumnStrip';
import {
  formatCardDate,
  hubLastStatusLabel,
  inNextDaysLabel,
  lastDueDatePillLabel,
  lastStatementDaysLabel,
} from './cardsCopy';
import { BOX_NEUTRAL, BOX_SHELL, CARD_SHELL } from './cardsStatusChrome';
import { DaysPill, type DaysPillTone } from './DaysPill';
import { showHubDueSoonWarning } from './hubDueSoon';

type CardsHubCardProps = {
  status: CreditCardStatusResult;
  currencySymbol: string;
  dateDisplayFormat: DateDisplayFormat;
  amountDisplayFormat: AmountDisplayFormat;
  onPress?: () => void;
  /** Bill trackers have no ledger outstanding. */
  hideOutstanding?: boolean;
  /** Tracker-only corner fold (e.g. BILL). Ledger cards omit this. */
  cornerRibbon?: string;
  /**
   * Override last-cycle Due / Paid / Pending. `null` paints an em dash
   * (statement amount not entered). Omit to use `status.hub.last`.
   */
  lastDueMinor?: number | null;
  lastPaidMinor?: number | null;
  lastPendingMinor?: number | null;
  /**
   * Tracker tiles: hide Due · Paid · Pending when the statement amount
   * is not entered. Ledger cards omit this (always show the money row).
   */
  hideLastMoney?: boolean;
  /**
   * Tracker last statement: green via chip under due date when paid
   * (Toggle / Payment / Tog+Pay). Ledger cards omit this.
   */
  lastPaidViaLabel?: string | null;
};

function plainMoney(
  minor: number,
  currencySymbol: string,
  amountDisplayFormat: AmountDisplayFormat,
): string {
  return formatMoneyMinor(minor, currencySymbol, amountDisplayFormat).text;
}

function HubCol({
  label,
  children,
  pill,
}: {
  label: string;
  children: ReactNode;
  pill?: { label: string; tone: DaysPillTone };
}): ReactElement {
  return (
    <View style={styles.centerCol}>
      <Text style={styles.lab}>{label}</Text>
      {children}
      {pill ? (
        <DaysPill label={pill.label} tone={pill.tone} align="center" />
      ) : null}
    </View>
  );
}

function HubVal({
  children,
  tone,
}: {
  children: string;
  tone?: 'paid' | 'pend' | 'pos';
}) {
  return (
    <Text
      style={[
        styles.val,
        tone === 'paid' && styles.valPaid,
        tone === 'pend' && styles.valPend,
        tone === 'pos' && styles.valPos,
      ]}
      numberOfLines={2}
      adjustsFontSizeToFit
      minimumFontScale={0.7}
    >
      {children}
    </Text>
  );
}

function lastStatusShell(status: HubLastStatus): CycleShellColor {
  if (status.kind === 'paid') return 'green';
  return 'red';
}

/** Header status: unpaid (due / overdue) is red; paid is green. */
function lastStatusPillTone(status: HubLastStatus): DaysPillTone {
  if (status.kind === 'paid') return 'ok';
  return 'warn';
}

/** Under due date: countdown stays grey like Current statement. */
function lastDueDatePillTone(status: HubLastStatus): DaysPillTone {
  if (status.kind === 'paid') return 'ok';
  if (status.kind === 'overdue') return 'warn';
  return 'grey';
}

function HubStatementDatesRow({
  periodStartIso,
  periodEndIso,
  statementDateIso,
  statementPill,
  dueDateIso,
  duePill,
  dateDisplayFormat,
}: {
  periodStartIso: string;
  periodEndIso: string;
  statementDateIso: string;
  statementPill: { label: string; tone: DaysPillTone };
  dueDateIso: string;
  duePill: { label: string; tone: DaysPillTone };
  dateDisplayFormat: DateDisplayFormat;
}): ReactElement {
  return (
    <CardsColumnStrip columns={3}>
      <HubCol label="Period">
        <Text style={styles.periodLine}>
          {formatCardDate(periodStartIso, dateDisplayFormat)}
        </Text>
        <Text style={styles.periodLine}>
          {formatCardDate(periodEndIso, dateDisplayFormat)}
        </Text>
      </HubCol>
      <HubCol label="Statement date" pill={statementPill}>
        <HubVal>{formatCardDate(statementDateIso, dateDisplayFormat)}</HubVal>
      </HubCol>
      <HubCol label="Due date" pill={duePill}>
        <HubVal>{formatCardDate(dueDateIso, dateDisplayFormat)}</HubVal>
      </HubCol>
    </CardsColumnStrip>
  );
}

/** Outer hub card hue: overdue/pending red, else open current blue, else paid green. */
function hubCardHue(hub: CreditCardHubFields): CycleShellColor | null {
  if (hub.incomplete) return null;
  if (hub.last && hub.last.status.kind !== 'paid') return 'red';
  if (hub.current) return 'blue';
  if (hub.last?.status.kind === 'paid') return 'green';
  return null;
}

function hubMoneyLabel(
  override: number | null | undefined,
  fallback: number,
  currencySymbol: string,
  amountDisplayFormat: AmountDisplayFormat,
): string {
  if (override === null) return '—';
  return plainMoney(
    override ?? fallback,
    currencySymbol,
    amountDisplayFormat,
  );
}

export function CardsHubCard({
  status,
  currencySymbol,
  dateDisplayFormat,
  amountDisplayFormat,
  onPress,
  hideOutstanding = false,
  cornerRibbon,
  lastDueMinor,
  lastPaidMinor,
  lastPendingMinor,
  hideLastMoney = false,
  lastPaidViaLabel,
}: CardsHubCardProps) {
  const { hub } = status;
  const emoji = resolveAccountEmoji(hub.icon, 'Credit card');
  const tappable = onPress != null && !hub.incomplete;
  const cardHue = hubCardHue(hub);
  const dueSoon = showHubDueSoonWarning(hub);

  const body = (
    <View
      style={[
        styles.card,
        cardHue ? CARD_SHELL[cardHue] : null,
        cornerRibbon ? styles.cardClip : null,
      ]}
    >
      {cornerRibbon ? (
        <View
          pointerEvents="none"
          style={styles.ribbonClip}
          accessible={false}
          collapsable={false}
        >
          <View style={styles.ribbonBand}>
            <Text style={styles.ribbonText}>{cornerRibbon}</Text>
          </View>
        </View>
      ) : null}
      <View style={styles.cardBody}>
        <View
          style={[styles.nameRow, cornerRibbon ? styles.nameRowWithRibbon : null]}
        >
        <View style={styles.nameCluster}>
          <Text style={styles.name} numberOfLines={1}>
            {emoji} {hub.name}
          </Text>
          {dueSoon ? (
            <Ionicons
              name="warning"
              size={iconSize.chevron}
              color={colors.accentOrange}
              accessibilityLabel="Statement pending payment before due date"
              style={styles.dueWarnIcon}
            />
          ) : null}
        </View>
        {hideOutstanding ? null : (
          <MoneyText
            minor={hub.outstandingDisplayMinor}
            currencySymbol={currencySymbol}
            amountDisplayFormat={amountDisplayFormat}
            style={styles.outstanding}
            numberOfLines={1}
          />
        )}
      </View>

      {hub.incomplete ? (
        <View style={styles.badgeRow}>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>Set billing details</Text>
          </View>
        </View>
      ) : null}

      {!hub.incomplete ? (
        <View
          style={[
            styles.box,
            hub.last
              ? BOX_SHELL[lastStatusShell(hub.last.status)]
              : BOX_NEUTRAL,
          ]}
        >
          {hub.last ? (
            <>
              <View style={styles.lastHead}>
                <Text style={[styles.boxHead, styles.lastBoxHead]}>
                  Last statement
                </Text>
                <DaysPill
                  label={hubLastStatusLabel(hub.last.status)}
                  tone={lastStatusPillTone(hub.last.status)}
                  style={styles.lastPill}
                />
              </View>
              <HubStatementDatesRow
                periodStartIso={hub.last.periodStartIso}
                periodEndIso={hub.last.periodEndIso}
                statementDateIso={hub.last.statementDateIso}
                statementPill={{
                  label: lastStatementDaysLabel(hub.last.statementDays),
                  tone: 'grey',
                }}
                dueDateIso={hub.last.dueDateIso}
                duePill={{
                  label:
                    hub.last.status.kind === 'paid' && lastPaidViaLabel
                      ? lastPaidViaLabel
                      : lastDueDatePillLabel(hub.last.status),
                  tone: lastDueDatePillTone(hub.last.status),
                }}
                dateDisplayFormat={dateDisplayFormat}
              />
              {hideLastMoney ? null : (
                <View style={styles.lastMoney}>
                  <CardsColumnStrip columns={3}>
                    <HubCol label="Due">
                      <HubVal>
                        {hubMoneyLabel(
                          lastDueMinor,
                          hub.last.dueMinor,
                          currencySymbol,
                          amountDisplayFormat,
                        )}
                      </HubVal>
                    </HubCol>
                    <HubCol label="Paid">
                      <HubVal tone="paid">
                        {hubMoneyLabel(
                          lastPaidMinor,
                          hub.last.paidMinor,
                          currencySymbol,
                          amountDisplayFormat,
                        )}
                      </HubVal>
                    </HubCol>
                    <HubCol label="Pending">
                      <HubVal
                        tone={
                          lastPendingMinor === null
                            ? undefined
                            : !isSettledForStatus(
                                lastPendingMinor ?? hub.last.pendingMinor,
                              )
                              ? 'pend'
                              : 'paid'
                        }
                      >
                        {hubMoneyLabel(
                          lastPendingMinor,
                          hub.last.pendingMinor,
                          currencySymbol,
                          amountDisplayFormat,
                        )}
                      </HubVal>
                    </HubCol>
                  </CardsColumnStrip>
                </View>
              )}
            </>
          ) : (
            <Text style={[styles.boxHead, styles.lastTitleOnly]}>
              Last statement: none yet
            </Text>
          )}
        </View>
      ) : null}

      {!hub.incomplete && hub.current ? (
        <View style={[styles.box, BOX_SHELL.blue]}>
          <Text style={styles.boxHead}>Current statement</Text>
          <HubStatementDatesRow
            periodStartIso={hub.current.periodStartIso}
            periodEndIso={hub.current.periodEndIso}
            statementDateIso={hub.current.statementDateIso}
            statementPill={{
              label: inNextDaysLabel(Math.max(0, hub.current.statementDays)),
              tone: 'grey',
            }}
            dueDateIso={hub.current.dueDateIso}
            duePill={{
              label: inNextDaysLabel(Math.max(0, hub.current.dueDays)),
              tone: 'grey',
            }}
            dateDisplayFormat={dateDisplayFormat}
          />
        </View>
      ) : null}

      {hub.limit ? (
        <View style={[styles.box, BOX_NEUTRAL]}>
          <CardsColumnStrip columns={3}>
            <HubCol label="Limit">
              <HubVal>
                {plainMoney(
                  hub.limit.totalMinor,
                  currencySymbol,
                  amountDisplayFormat,
                )}
              </HubVal>
            </HubCol>
            <HubCol label="Used">
              <HubVal>
                {plainMoney(
                  hub.limit.usedMinor,
                  currencySymbol,
                  amountDisplayFormat,
                )}
              </HubVal>
            </HubCol>
            <HubCol label="Avail">
              <HubVal tone="pos">
                {plainMoney(
                  hub.limit.availableMinor,
                  currencySymbol,
                  amountDisplayFormat,
                )}
              </HubVal>
            </HubCol>
          </CardsColumnStrip>
        </View>
      ) : null}
      </View>
    </View>
  );

  if (tappable) {
    return (
      <AppPressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={
          cornerRibbon
            ? `${hub.name} ${cornerRibbon.toLowerCase()} tracker`
            : `${hub.name} statements`
        }
      >
        {body}
      </AppPressable>
    );
  }
  return body;
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.card,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
  },
  cardClip: {
    overflow: 'hidden',
  },
  /**
   * Padding lives here so a corner ribbon can sit on the card border box
   * (RN absolute layout is inside padding; CSS overlays are not).
   */
  cardBody: {
    paddingVertical: space[14],
    paddingHorizontal: space[12],
    gap: space[10],
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[10],
  },
  /** Clear the top-right BILL fold so a long name does not run under it. */
  nameRowWithRibbon: {
    paddingRight: space[52],
  },
  nameCluster: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[6],
    minWidth: 0,
  },
  name: {
    flexShrink: 1,
    fontFamily: fonts.bold,
    fontSize: fontSize.lg,
    color: colors.textPrimary,
  },
  /**
   * True card corner (padding is on `cardBody`). A nested clip that sat
   * inside padding left a gap under the top border. Do not use a negative
   * `top` on the band — that clips BILL off the card.
   */
  ribbonClip: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: space[72],
    height: space[72],
    overflow: 'hidden',
    zIndex: 1,
  },
  /**
   * 45° so the strip meets the top and right edges equally. 32° either
   * left a gap on top or, when pulled up, ate the label.
   */
  ribbonBand: {
    position: 'absolute',
    top: space[16],
    right: -space[32],
    width: space[72] + space[32],
    paddingVertical: space[4],
    backgroundColor: colors.accentPurple,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '45deg' }],
  },
  ribbonText: {
    fontFamily: fonts.extrabold,
    fontSize: fontSize.xs,
    lineHeight: fontSize.xs + 2,
    letterSpacing: 1.2,
    color: colors.background,
    textAlign: 'center',
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  dueWarnIcon: {
    flexShrink: 0,
  },
  outstanding: {
    fontFamily: fonts.extrabold,
    fontSize: fontSize.lg,
  },
  badgeRow: {
    flexDirection: 'row',
  },
  badge: {
    paddingHorizontal: space[10],
    paddingVertical: space[4],
    borderRadius: radii.pill,
    backgroundColor: colors.accentOrangeSoft,
    borderWidth: 1,
    borderColor: colors.orangeA40,
  },
  badgeText: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.base,
    color: colors.accentOrange,
  },
  box: {
    borderRadius: radii.md,
    borderWidth: 1,
    padding: space[4],
    gap: space[6],
  },
  boxHead: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.base,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    textAlign: 'center',
  },
  centerCol: {
    alignItems: 'center',
  },
  lab: {
    fontFamily: fonts.medium,
    fontSize: fontSize.base,
    color: colors.textMuted,
    marginBottom: 2,
    textAlign: 'center',
  },
  val: {
    fontFamily: fonts.bold,
    fontSize: fontSize.base,
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
  },
  valPaid: {
    color: colors.moneyPositive,
  },
  valPend: {
    color: colors.moneyNegative,
  },
  valPos: {
    color: colors.moneyPositive,
  },
  periodLine: {
    fontFamily: fonts.bold,
    fontSize: fontSize.base,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  lastHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
  },
  lastBoxHead: {
    flex: 1,
    minWidth: 0,
    textAlign: 'center',
  },
  lastTitleOnly: {
    flex: undefined,
    textAlign: 'center',
  },
  lastPill: {
    marginTop: 0,
    alignSelf: 'center',
  },
  lastMoney: {
    paddingTop: space[6],
    borderTopWidth: 1,
    borderTopColor: colors.fieldBorder,
  },
});
