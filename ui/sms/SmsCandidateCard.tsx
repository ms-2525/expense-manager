/**
 * SMS inbox candidate — Option E ledger chrome + SMS-specific fields (PRD §7.1).
 */

import { memo, useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';

import {
  accountLabelForHome,
  collectSmsParseCautions,
  type SmsParseCautionKind,
} from '@/domain/sms';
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
import { MotionView } from '@/ui/motion';
import { moneyColor, moneyColorRoleForSigned } from '@/ui/presentation';
import { SmsParseCautionStrip } from '@/ui/sms/SmsParseCautionStrip';
import {
  formatSmsReceivedLine,
  smsCandidateDateTimeLabels,
  smsInboxCardTimeLine,
} from '@/ui/sms/formatSmsDisplay';
import {
  colors,
  fonts,
  fontSize,
  moneyFlow,
  radii,
  space,
  textStyles,
} from '@/ui/theme/tokens';

/** Shown under the date column, not in the left caution strip. */
const DATE_SOURCE_KINDS: readonly SmsParseCautionKind[] = [
  'dateSourceMessage',
  'dateSourceReceived',
];

/** Matches `amountCol.top` — body must clear absolute meta (amount/date/source). */
const META_COL_TOP = space[10] + space[2];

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
  const [metaWidth, setMetaWidth] = useState(96);
  const [metaHeight, setMetaHeight] = useState(0);

  const toggleExpand = useCallback(() => {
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
  const parseCautions = collectSmsParseCautions(candidate);
  const dateSourceCaution = parseCautions.find((c) =>
    DATE_SOURCE_KINDS.includes(c.kind),
  );
  const messageDateMismatch = parseCautions.some(
    (c) => c.kind === 'dateFarFromReceived',
  );
  const { date: dateLabel, time: timeLabel } = smsCandidateDateTimeLabels(
    candidate,
    dateDisplayFormat,
    timeDisplayFormat,
  );
  const timeLine = smsInboxCardTimeLine(timeLabel, candidate.dateSource);

  // Absolute meta column does not stretch the card — grow body to fit amount/date/"In message".
  const bodyMinHeight =
    metaHeight > 0
      ? META_COL_TOP + metaHeight + space[10]
      : undefined;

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
      <View style={[styles.body, bodyMinHeight != null && { minHeight: bodyMinHeight }]}>
        <View
          style={styles.amountCol}
          onLayout={(e) => {
            const { width, height } = e.nativeEvent.layout;
            const w = Math.ceil(width);
            const h = Math.ceil(height);
            setMetaWidth((prev) => (prev === w ? prev : w));
            setMetaHeight((prev) => (prev === h ? prev : h));
          }}
        >
          {amount ? (
            <Text
              style={[
                styles.amount,
                {
                  color: moneyColor(moneyColorRoleForSigned(amount.minor)),
                },
              ]}
              numberOfLines={1}
            >
              {amount.text}
            </Text>
          ) : (
            <Text style={styles.amountMissing} numberOfLines={2}>
              Amount not detected
            </Text>
          )}
          <Text
            style={[
              styles.date,
              messageDateMismatch && styles.dateMessageMismatch,
            ]}
          >
            {dateLabel}
          </Text>
          {timeLine ? (
            <Text
              style={[
                timeLine.missing ? styles.timeMissing : styles.date,
                !timeLine.missing &&
                  messageDateMismatch &&
                  styles.dateMessageMismatch,
              ]}
              numberOfLines={timeLine.missing ? 2 : 1}
            >
              {timeLine.text}
            </Text>
          ) : null}
          {dateSourceCaution ? (
            <View style={styles.dateSourceWrap}>
              <SmsParseCautionStrip cautions={[dateSourceCaution]} />
            </View>
          ) : null}
        </View>

        <View
          style={[
            styles.story,
            { borderLeftColor: flow.solid, paddingRight: metaWidth + space[10] },
          ]}
        >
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
          <SmsParseCautionStrip
            cautions={parseCautions}
            excludeKinds={DATE_SOURCE_KINDS}
          />
          <Subtext
            style={styles.smsBody}
            numberOfLines={expanded ? undefined : 3}
          >
            {candidate.body}
          </Subtext>
          {expanded ? (
            <MotionView>
              <Subtext style={styles.smsReceived}>
                {formatSmsReceivedLine(
                  candidate.receivedAt,
                  dateDisplayFormat,
                  timeDisplayFormat,
                )}
              </Subtext>
            </MotionView>
          ) : null}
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
  body: {
    position: 'relative',
    paddingVertical: space[10],
    paddingRight: space[10],
    paddingLeft: space[10],
  },
  story: {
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
    backgroundColor: colors.primaryA92,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  accountGlyph: {
    fontSize: textStyles.accountNamePill.fontSize,
    lineHeight: textStyles.accountNamePill.fontSize + 2,
  },
  accountPillText: {
    ...textStyles.accountNamePill,
    color: colors.onPrimaryLabel,
    flexShrink: 1,
  },
  smsBody: {
    marginTop: space[2],
  },
  smsReceived: {
    marginTop: space[4],
  },
  // Absolute meta column; story paddingRight from onLayout width (Android flex gutters).
  amountCol: {
    position: 'absolute',
    top: META_COL_TOP,
    right: space[10],
    alignItems: 'flex-end',
    zIndex: 1,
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
    maxWidth: 120,
  },
  date: {
    fontFamily: fonts.bold,
    fontSize: fontSize.base,
    color: colors.textSoft,
    textAlign: 'right',
    marginTop: space[2],
  },
  dateSourceWrap: {
    marginTop: space[4],
    marginBottom: space[2],
    alignItems: 'flex-end',
  },
  dateMessageMismatch: {
    color: colors.btnWarningLabel,
  },
  timeMissing: {
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
    color: colors.btnWarningLabel,
    textAlign: 'right',
    marginTop: space[2],
    lineHeight: fontSize.sm + 4,
    maxWidth: 120,
  },
});
