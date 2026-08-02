/**
 * SMS inbox candidate — Option E ledger chrome + SMS-specific fields (PRD §7.1).
 */

import { format, parseISO } from 'date-fns';
import { memo, useCallback, useState } from 'react';
import {
  LayoutAnimation,
  Platform,
  StyleSheet,
  Text,
  UIManager,
  View,
} from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';

import { accountLabelForHome, isMessageDateFarFromReceived } from '@/domain/sms';
import type { SmsAccountChip, SmsCandidate } from '@/domain/sms';
import type { DateDisplayFormat, TimeDisplayFormat } from '@/domain/dates';
import {
  formatSignedMoneyMinor,
  type AmountDisplayFormat,
} from '@/domain/money';
import type { TransactionType } from '@/domain/transactions';
import { resolveAccountEmoji } from '@/ui/components/EmojiIcon';
import { LeadingEmoji } from '@/ui/components/LeadingEmoji';
import { Subtext } from '@/ui/components/Subtext';
import { ledgerKindLabel } from '@/ui/components/transactionLedgerRow';
import { moneyColorRoleForSigned } from '@/ui/presentation';
import { SmsDateSourceBadge } from '@/ui/sms/SmsDateSourceBadge';
import { formatSmsTimestamp } from '@/ui/sms/formatSmsLastSyncAt';
import {
  colors,
  fonts,
  fontSize,
  moneyFlow,
  radii,
  space,
} from '@/ui/theme/tokens';

type SmsCandidateCardProps = {
  candidate: SmsCandidate;
  accounts: readonly SmsAccountChip[];
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
  dateDisplayFormat: DateDisplayFormat;
  timeDisplayFormat: TimeDisplayFormat;
  showAccountLabel?: boolean;
  /** Flatten bottom corners when action footer is attached below. */
  footerAttached?: boolean;
};

if (
  Platform.OS === 'android' &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const EXPAND_ANIMATION = LayoutAnimation.create(
  180,
  LayoutAnimation.Types.easeInEaseOut,
  LayoutAnimation.Properties.opacity,
);

function accountForPill(
  match: SmsCandidate['accountMatch'],
  accounts: readonly SmsAccountChip[],
): {
  label: string;
  icon: string | null;
  type: string | null;
} | null {
  if (match.kind === 'unique') {
    const account = accounts.find(
      (a) => a.accountId === match.matchedAccountIds[0],
    );
    return {
      label: account?.accountName ?? 'Unknown',
      icon: account?.accountIcon ?? null,
      type: account?.accountType ?? null,
    };
  }
  return {
    label: accountLabelForHome(match, accounts),
    icon: null,
    type: null,
  };
}

function formatCandidateDate(candidate: SmsCandidate): string {
  const date = parseISO(candidate.transactionDate);
  if (candidate.dateSource === 'received' && candidate.transactionTime) {
    const timePart = candidate.transactionTime.slice(0, 5);
    return `${format(date, 'd MMM')} · ${timePart}`;
  }
  return format(date, 'd MMM yyyy');
}

export const SmsCandidateCard = memo(function SmsCandidateCard({
  candidate,
  accounts,
  currencySymbol,
  amountDisplayFormat,
  dateDisplayFormat,
  timeDisplayFormat,
  showAccountLabel = true,
  footerAttached = false,
}: SmsCandidateCardProps) {
  const [expanded, setExpanded] = useState(false);

  const toggleExpand = useCallback(() => {
    LayoutAnimation.configureNext(EXPAND_ANIMATION);
    setExpanded((v) => !v);
  }, []);
  const type = candidate.typeGuess as TransactionType;
  const flow = moneyFlow[candidate.typeGuess];
  const kind = ledgerKindLabel(type);
  const amountMissing = candidate.amountMinor == null;
  const signedMinor = amountMissing
    ? 0
    : candidate.typeGuess === 'income'
      ? candidate.amountMinor!
      : -candidate.amountMinor!;
  const amount = amountMissing
    ? null
    : formatSignedMoneyMinor(signedMinor, currencySymbol, amountDisplayFormat);
  const account = showAccountLabel
    ? accountForPill(candidate.accountMatch, accounts)
    : null;
  const accountEmoji =
    candidate.accountMatch.kind === 'unique' && account
      ? resolveAccountEmoji(account.icon, account.type)
      : null;
  const pills: { key: string; label: string }[] = [];
  if (candidate.possibleDuplicate) {
    pills.push({ key: 'dup', label: 'Possible duplicate' });
  }
  const messageDateMismatch = isMessageDateFarFromReceived(candidate);

  return (
    <AppPressable
      accessibilityRole="button"
      accessibilityLabel="SMS candidate"
      onPress={toggleExpand}
      style={({ pressed }) => [
        styles.card,
        footerAttached && styles.cardFooterAttached,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.row}>
        <View style={[styles.story, { borderLeftColor: flow.solid }]}>
          <View style={styles.kindRow}>
            <Text style={[styles.kind, { color: flow.solid }]}>{kind}</Text>
            {account ? (
              <View style={styles.accountPill}>
                {accountEmoji ? (
                  <LeadingEmoji emoji={accountEmoji} style={styles.accountGlyph} />
                ) : null}
                <Text style={styles.accountPillText} numberOfLines={1}>
                  {account.label}
                </Text>
              </View>
            ) : null}
          </View>
          {pills.length > 0 ? (
            <View style={styles.pillRow}>
              {pills.map((pill) => (
                <View key={pill.key} style={[styles.pill, styles.pillDup]}>
                  <Text style={[styles.pillLabel, styles.pillLabelDup]} numberOfLines={1}>
                    {pill.label}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}
          <Subtext
            style={styles.smsBody}
            numberOfLines={expanded ? undefined : 3}
          >
            {candidate.body}
          </Subtext>
          {expanded ? (
            <Subtext style={styles.smsReceived}>
              {`[SMS Rcvd: ${formatSmsTimestamp(
                candidate.receivedAt,
                dateDisplayFormat,
                timeDisplayFormat,
              )}]`}
            </Subtext>
          ) : null}
        </View>

        <View style={styles.amountCol}>
          {amount ? (
            <Text
              style={[
                styles.amount,
                {
                  color:
                    moneyColorRoleForSigned(amount.minor) === 'positive'
                      ? colors.moneyPositive
                      : colors.moneyNegative,
                },
              ]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.7}
            >
              {amount.text}
            </Text>
          ) : (
            <Text style={styles.amountMissing}>Amount not detected</Text>
          )}
          <Text
            style={[
              styles.date,
              messageDateMismatch && styles.dateMessageMismatch,
            ]}
          >
            {formatCandidateDate(candidate)}
          </Text>
          <SmsDateSourceBadge dateSource={candidate.dateSource} />
        </View>
      </View>
    </AppPressable>
  );
});

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  cardFooterAttached: {
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    borderBottomWidth: 0,
  },
  pressed: {
    opacity: 0.88,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space[10],
    paddingVertical: space[10],
    paddingRight: space[10],
    paddingLeft: space[10],
  },
  story: {
    flex: 1,
    minWidth: 0,
    borderLeftWidth: 3,
    paddingLeft: space[10],
    gap: space[4],
  },
  kindRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: space[6],
    minWidth: 0,
  },
  kind: {
    fontFamily: fonts.extrabold,
    fontSize: fontSize['2xs'],
    textTransform: 'uppercase',
    letterSpacing: 0.45,
    flexShrink: 0,
  },
  accountPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    maxWidth: '100%',
    flexShrink: 1,
    paddingHorizontal: space[6],
    paddingVertical: 1,
    borderRadius: radii.pill,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: 'rgba(28, 108, 255, 0.42)',
  },
  accountGlyph: {
    fontSize: fontSize['2xs'],
    lineHeight: fontSize['2xs'] + 2,
  },
  accountPillText: {
    fontFamily: fonts.extrabold,
    fontSize: fontSize['2xs'],
    color: colors.primaryBright,
    flexShrink: 1,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space[4],
    marginTop: space[2],
  },
  pill: {
    borderRadius: radii.pill,
    paddingHorizontal: space[8],
    paddingVertical: 2,
    maxWidth: '100%',
    borderWidth: 1,
  },
  pillDup: {
    backgroundColor: colors.accentPurpleSoft,
    borderColor: 'rgba(192, 132, 252, 0.35)',
  },
  pillLabel: {
    fontFamily: fonts.medium,
    fontSize: fontSize.xs,
    color: colors.textSoft,
  },
  pillLabelDup: {
    color: colors.accentPurple,
  },
  smsBody: {
    marginTop: space[2],
  },
  smsReceived: {
    marginTop: space[4],
  },
  amountCol: {
    alignItems: 'flex-end',
    flexShrink: 0,
    minWidth: 88,
    maxWidth: '42%',
    paddingTop: space[2],
  },
  amount: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.lg,
    textAlign: 'right',
  },
  amountMissing: {
    fontFamily: fonts.bold,
    fontSize: fontSize.md,
    color: colors.btnWarningLabel,
    textAlign: 'right',
    lineHeight: fontSize.md + 4,
  },
  date: {
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
    color: colors.textSoft,
    textAlign: 'right',
    marginTop: space[2],
  },
  dateMessageMismatch: {
    color: colors.btnWarningLabel,
  },
});
