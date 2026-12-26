/**
 * Account ledger / global recent row — Option E split layout inside a bordered
 * surface card (Ivy-inspired separation: each txn reads as its own block).
 */

import { Ionicons } from '@expo/vector-icons';
import { memo, type ComponentProps } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';
import { LedgerCashbackPill } from '@/ui/components/LedgerCashbackPill';

import { showsReconciledTick } from '@/domain/bankCheck';
import {
  formatMoneyMinor,
  formatRunningBalanceCaption,
  formatSignedCashback,
  formatSignedMoneyMinor,
  ledgerSignedCashbackMinor,
  type AmountDisplayFormat,
} from '@/domain/money';
import {
  ledgerAccountPillIsArchived,
  type TransactionType,
} from '@/domain/transactions';
import { resolveRewardPointValuePaise } from '@/features/rewardConversion';
import type { TransactionStatus } from '@/storage/local';
import {
  cashbackCaptionColor,
  isGlobalTransferAmountNeutral,
  moneyColor,
  moneyColorRoleForSigned,
  type LedgerListScope,
} from '@/ui/presentation';
import {
  ledgerCategoryTitle,
  ledgerKindLabel,
  ledgerPills,
  type LedgerRowPresentation,
} from '@/ui/components/transactionLedgerRow';
import {
  TRANSACTION_SOURCE_ICON_SIZE,
  transactionSourceIcon,
} from '@/ui/components/transactionSourceIcon';
import { resolveAccountEmoji } from '@/ui/components/EmojiIcon';
import { GradientSurface } from '@/ui/components/GradientSurface';
import { LeadingEmoji } from '@/ui/components/LeadingEmoji';
import { ReconciledCheckBadge } from '@/ui/components/ReconciledCheckBadge';
import { Subtext } from '@/ui/components/Subtext';
import { resolveMasterEmoji } from '@/ui/emoji/masterEmoji';
import {
  cardGradients,
  colors,
  fonts,
  fontSize,
  layout,
  moneyFlow,
  radii,
  space,
  textStyles,
} from '@/ui/theme/tokens';

export type TransactionLedgerCardLine = LedgerRowPresentation & {
  remarks?: string | null;
  categoryIcon?: string | null;
  subcategoryIcon?: string | null;
  /** Running balance after this line (account ledger only). */
  balanceAfterMinor?: number;
  /** Source status for the card marks row (manual = omit). */
  status?: TransactionStatus | null;
  /** Owner’s own tick — when true, show ReconciledCheckBadge on the kind row. */
  isReconciled?: boolean;
  /**
   * Bank check tick reason — this account has a matching saved day whose top
   * transaction is this row. Same badge as the hand tick; show when either.
   */
  bankCheckTick?: boolean;
  /**
   * When true, show a link mark in the card marks row (child with a link
   * target or parent that has linked children).
   */
  isLinked?: boolean;
  /** When true, show a file mark in the card marks row (has attachment). */
  hasAttachment?: boolean;
};

type LedgerCardMark = {
  key: string;
  name: ComponentProps<typeof Ionicons>['name'];
  accessibilityLabel: string;
};

const LINKED_MARK: LedgerCardMark = {
  key: 'link',
  name: 'link-outline',
  accessibilityLabel: 'Linked transaction',
};

const ATTACHMENT_MARK: LedgerCardMark = {
  key: 'attachment',
  name: 'document-attach-outline',
  accessibilityLabel: 'Has attachment',
};

/** Income / expense / transfer rail on the card’s outer left edge. */
const TYPE_RAIL_WIDTH = 5;

type TransactionLedgerCardProps = {
  line: TransactionLedgerCardLine;
  /** Signed amount shown on the row. */
  amountMinor: number;
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
  onPress: () => void;
  /**
   * Global list: account identity under the type rail
   * (e.g. "HDFC" or from-name when transfer uses accountToLabel).
   */
  accountLabel?: string | null;
  /** Raw account icon; resolved with accountType for the pill. */
  accountIcon?: string | null;
  accountType?: string | null;
  /** Transfer: destination account name (renders "from → to" in one pill). */
  accountToLabel?: string | null;
  accountToIcon?: string | null;
  accountToType?: string | null;
  /** Grey the from / primary account pill (archived pot). */
  accountArchived?: boolean;
  /** Grey the transfer to-account on the pill. */
  accountToArchived?: boolean;
  /**
   * Account ledger shows running balance; multi-account lists hide it.
   */
  showRunningBalance?: boolean;
  /**
   * Cash-flow list scope. Defaults from `showRunningBalance` when omitted.
   * Portfolio (global): transfer unsigned; account: transfer signed +/−.
   */
  ledgerScope?: LedgerListScope;
  /**
   * When true (default), card re-applies Screen L/R inset for bleed lists.
   * Set false when the parent is already padded (e.g. Analysis reports).
   */
  applyScreenInset?: boolean;
  /**
   * Flatten bottom corners / border so a {@link LedgerCardActionFooter}
   * can attach under the card (SMS inbox + catch-up).
   */
  footerAttached?: boolean;
  /**
   * Inner L/R padding of the card row. Default `space[10]`.
   * Pass half (e.g. `space[5]`) in tight overlays so content can use more width.
   */
  contentPaddingHorizontal?: number;
  /**
   * Optional pre-formatted date under the amount (right column).
   * Used when day headers are absent: detail linked partners, Top spends,
   * analysis drill sheets, transfers.
   */
  dateLabel?: string | null;
};

export const TransactionLedgerCard = memo(function TransactionLedgerCard({
  line,
  amountMinor,
  currencySymbol,
  amountDisplayFormat,
  onPress,
  accountLabel,
  accountIcon,
  accountType,
  accountToLabel,
  accountToIcon,
  accountToType,
  accountArchived = false,
  accountToArchived = false,
  showRunningBalance = true,
  ledgerScope: ledgerScopeProp,
  applyScreenInset = true,
  footerAttached = false,
  contentPaddingHorizontal = space[10],
  dateLabel = null,
}: TransactionLedgerCardProps) {
  // Multi-account lists omit running balance → portfolio transfer presentation.
  const listScope: LedgerListScope =
    ledgerScopeProp ?? (showRunningBalance ? 'account' : 'global');
  const transferNeutral = isGlobalTransferAmountNeutral(line.type, listScope);
  const amount = transferNeutral
    ? formatMoneyMinor(
        Math.abs(amountMinor),
        currencySymbol,
        amountDisplayFormat,
      )
    : formatSignedMoneyMinor(
        amountMinor,
        currencySymbol,
        amountDisplayFormat,
      );
  // Global transfer amount: neutral grey, a step brighter than textMuted so it
  // stays secondary to income/expense but still readable on the navy list.
  const amountColor = transferNeutral
    ? colors.transferNeutralAmount
    : moneyColor(moneyColorRoleForSigned(amount.minor));
  const balanceCaption =
    showRunningBalance && line.balanceAfterMinor != null
      ? formatRunningBalanceCaption(
          line.balanceAfterMinor,
          currencySymbol,
          amountDisplayFormat,
        )
      : null;
  const cashbackCaptionMinor = ledgerSignedCashbackMinor(
    amountMinor,
    line.cashbackPercentBp,
    line.type,
    resolveRewardPointValuePaise(line.rewardPointValuePaise),
  );

  const isInvestmentKind =
    line.type === 'expense' && line.categoryIsInvestment === true;
  const flow = isInvestmentKind
    ? {
        solid: colors.accentOrange,
        soft: colors.accentOrangeSoft,
        border: colors.orangeA45,
      }
    : line.type === 'income'
      ? moneyFlow.income
      : line.type === 'expense'
        ? moneyFlow.expense
        : moneyFlow.transfer;

  const kind = ledgerKindLabel(
    line.type as TransactionType,
    line.categoryIsInvestment,
  );
  const presentation: LedgerRowPresentation = {
    ...line,
    deltaMinor: line.deltaMinor ?? amountMinor,
  };
  const title = ledgerCategoryTitle(presentation);
  const notes = line.remarks?.trim() ?? '';
  const pills = ledgerPills(line);
  const catEmoji =
    line.type !== 'transfer' ? resolveMasterEmoji(line.categoryIcon) : null;
  const subEmoji =
    line.type !== 'transfer' ? resolveMasterEmoji(line.subcategoryIcon) : null;
  const catName =
    line.type !== 'transfer' ? (line.categoryName?.trim() ?? '') : '';
  const subName =
    line.type !== 'transfer' ? (line.subcategoryName?.trim() ?? '') : '';
  const showCatSubIcons = line.type !== 'transfer' && (catName || subName);
  const fromName = accountLabel?.trim() ?? '';
  const toName = accountToLabel?.trim() ?? '';
  /**
   * Global transfer: absolute From → To with both icons.
   * Account ledger: counterparty-only “From/To Federal” with other-account icon.
   */
  const showTransferPath =
    line.type === 'transfer' && Boolean(fromName && toName);
  const counterpartyName = line.counterpartyAccountName?.trim() ?? '';
  const showTransferCounterparty =
    line.type === 'transfer' && Boolean(counterpartyName) && !showTransferPath;
  const transferDirectionLabel =
    showTransferCounterparty
      ? (line.deltaMinor ?? amountMinor) >= 0
        ? 'From'
        : 'To'
      : null;
  /** Account pill for global income/expense (single account) only. */
  const showAccount = Boolean(fromName) && !showTransferPath;
  const pillArchived = ledgerAccountPillIsArchived(
    accountArchived,
    Boolean(toName) && accountToArchived,
  );
  const fromEmoji =
    showAccount || showTransferPath
      ? resolveAccountEmoji(accountIcon, accountType)
      : null;
  const toEmoji =
    showTransferPath || toName
      ? resolveAccountEmoji(accountToIcon, accountToType)
      : null;
  const counterpartyEmoji = showTransferCounterparty
    ? resolveAccountEmoji(
        line.counterpartyAccountIcon,
        line.counterpartyAccountType,
      )
    : null;
  const sourceIcon = transactionSourceIcon(line.status);
  const marks: LedgerCardMark[] = [
    ...(line.isLinked ? [LINKED_MARK] : []),
    ...(line.hasAttachment ? [ATTACHMENT_MARK] : []),
    ...(sourceIcon
      ? [
          {
            key: 'source',
            name: sourceIcon.name,
            accessibilityLabel: sourceIcon.accessibilityLabel,
          },
        ]
      : []),
  ];

  return (
    // Outer View owns the 12px inset — margin on Pressable does not reliably
    // constrain the card when the list uses bleedHorizontal.
    <View style={applyScreenInset ? styles.cardInset : styles.cardFlush}>
      <AppPressable
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => pressed && styles.pressed}
      >
        {/*
          Type rail = left border of a normal View (not a child strip, not
          LinearGradient). Same borderRadius as the card so green/red/grey
          follows the top-left and bottom-left curves. Gradient fill is only
          the interior (custom variant, no own border).
        */}
        <View
          style={[
            styles.cardShell,
            footerAttached && styles.cardShellFooterAttached,
            {
              borderLeftWidth: TYPE_RAIL_WIDTH,
              borderLeftColor: flow.solid,
            },
          ]}
        >
          <GradientSurface
            variant="custom"
            borderRadius={0}
            borderWidth={0}
          >
            <View
              style={[
                styles.row,
                {
                  paddingLeft: contentPaddingHorizontal,
                  paddingRight: contentPaddingHorizontal,
                  paddingBottom: marks.length > 0 ? space[4] : space[10],
                },
              ]}
            >
              <View style={styles.story}>
                <View style={styles.kindRow}>
                  <Text style={[styles.kind, { color: flow.solid }]}>
                    {kind}
                  </Text>
                  {showAccount ? (
                    <View
                      style={[
                        styles.accountPill,
                        pillArchived && styles.accountPillArchived,
                      ]}
                    >
                      {fromEmoji ? (
                        <LeadingEmoji
                          emoji={fromEmoji}
                          style={styles.accountGlyph}
                        />
                      ) : null}
                      <Text
                        style={[
                          styles.accountPillText,
                          accountArchived && styles.accountPillTextArchived,
                        ]}
                        numberOfLines={1}
                      >
                        {fromName}
                      </Text>
                      {toName ? (
                        <>
                          <Text
                            style={[
                              styles.accountArrow,
                              pillArchived && styles.accountPillTextArchived,
                            ]}
                          >
                            →
                          </Text>
                          {toEmoji ? (
                            <LeadingEmoji
                              emoji={toEmoji}
                              style={styles.accountGlyph}
                            />
                          ) : null}
                          <Text
                            style={[
                              styles.accountPillText,
                              accountToArchived &&
                                styles.accountPillTextArchived,
                            ]}
                            numberOfLines={1}
                          >
                            {toName}
                          </Text>
                        </>
                      ) : null}
                    </View>
                  ) : null}
                  {showsReconciledTick(
                    line.isReconciled === true,
                    line.bankCheckTick === true,
                  ) ? (
                    <ReconciledCheckBadge />
                  ) : null}
                </View>
                {showTransferPath ? (
                  <View style={styles.titleRow}>
                    <View style={styles.titlePart}>
                      {fromEmoji ? (
                        <LeadingEmoji
                          emoji={fromEmoji}
                          style={styles.masterGlyph}
                        />
                      ) : null}
                      <Text
                        style={[
                          styles.title,
                          accountArchived && styles.titleArchived,
                        ]}
                        numberOfLines={1}
                      >
                        {fromName}
                      </Text>
                    </View>
                    <Text style={styles.transferArrow}>→</Text>
                    <View style={styles.titlePart}>
                      {toEmoji ? (
                        <LeadingEmoji
                          emoji={toEmoji}
                          style={styles.masterGlyph}
                        />
                      ) : null}
                      <Text
                        style={[
                          styles.title,
                          accountToArchived && styles.titleArchived,
                        ]}
                        numberOfLines={1}
                      >
                        {toName}
                      </Text>
                    </View>
                  </View>
                ) : showTransferCounterparty ? (
                  <View style={styles.titleRow}>
                    <Text style={styles.transferDirection} numberOfLines={1}>
                      {transferDirectionLabel}
                    </Text>
                    <View style={styles.titlePart}>
                      {counterpartyEmoji ? (
                        <LeadingEmoji
                          emoji={counterpartyEmoji}
                          style={styles.masterGlyph}
                        />
                      ) : null}
                      <Text
                        style={[
                          styles.title,
                          line.counterpartyAccountArchived &&
                            styles.titleArchived,
                        ]}
                        numberOfLines={1}
                      >
                        {counterpartyName}
                      </Text>
                    </View>
                  </View>
                ) : showCatSubIcons ? (
                  <View style={styles.titleRow}>
                    {catName ? (
                      <View style={styles.titlePart}>
                        {catEmoji ? (
                          <LeadingEmoji
                            emoji={catEmoji}
                            style={styles.masterGlyph}
                          />
                        ) : null}
                        <Text style={styles.title} numberOfLines={1}>
                          {catName}
                        </Text>
                      </View>
                    ) : null}
                    {catName && subName ? (
                      <Text style={styles.titleSep}> : </Text>
                    ) : null}
                    {subName ? (
                      <View style={styles.titlePart}>
                        {subEmoji ? (
                          <LeadingEmoji
                            emoji={subEmoji}
                            style={styles.masterGlyph}
                          />
                        ) : null}
                        <Text style={styles.title} numberOfLines={1}>
                          {subName}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                ) : title ? (
                  <Text style={styles.title} numberOfLines={1}>
                    {title}
                  </Text>
                ) : null}
                {pills.length > 0 ? (
                  <View style={styles.pillRow}>
                    {pills.map((pill) =>
                      pill.variant === 'cashback' ? (
                        <LedgerCashbackPill key={pill.key} label={pill.label} />
                      ) : (
                        <View
                          key={pill.key}
                          style={[
                            styles.pill,
                            pill.variant === 'payee' && styles.pillPayee,
                            pill.variant === 'mode' && styles.pillMode,
                            pill.variant === 'tag' && styles.pillTag,
                          ]}
                        >
                          <Text
                            style={[
                              styles.pillLabel,
                              pill.variant === 'tag' && styles.pillLabelTag,
                            ]}
                            numberOfLines={1}
                          >
                            {pill.label}
                          </Text>
                        </View>
                      ),
                    )}
                  </View>
                ) : null}
                {notes ? (
                  <Subtext style={styles.notes} numberOfLines={2}>
                    {notes}
                  </Subtext>
                ) : null}
              </View>

              <View style={styles.amountCol}>
                <Text
                  style={[styles.amount, { color: amountColor }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.7}
                >
                  {amount.text}
                </Text>
                {dateLabel ? (
                  <Text
                    style={styles.dateLabel}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.7}
                  >
                    {dateLabel}
                  </Text>
                ) : null}
                {cashbackCaptionMinor != null ? (
                  <Text
                    style={[
                      styles.cashbackAmt,
                      { color: cashbackCaptionColor(cashbackCaptionMinor) },
                    ]}
                    numberOfLines={1}
                  >
                    {
                      formatSignedCashback(
                        cashbackCaptionMinor,
                        currencySymbol,
                        amountDisplayFormat,
                      ).text
                    }
                  </Text>
                ) : null}
                {balanceCaption ? (
                  <Text
                    style={styles.balance}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.7}
                  >
                    {balanceCaption}
                  </Text>
                ) : null}
              </View>
            </View>
            {marks.length > 0 ? (
              <View
                style={[
                  styles.marksRow,
                  { paddingHorizontal: contentPaddingHorizontal },
                ]}
              >
                {marks.map((mark) => (
                  <View
                    key={mark.key}
                    style={styles.mark}
                    accessible
                    accessibilityLabel={mark.accessibilityLabel}
                  >
                    <Ionicons
                      name={mark.name}
                      size={TRANSACTION_SOURCE_ICON_SIZE}
                      color={colors.textMuted}
                    />
                  </View>
                ))}
              </View>
            ) : null}
          </GradientSurface>
        </View>
      </AppPressable>
    </View>
  );
});

const styles = StyleSheet.create({
  /**
   * Re-apply Screen L/R inset when parent list uses `bleedHorizontal`
   * (`layout.screenHorizontalPadding` = 12). Must be a View, not Pressable.
   */
  cardInset: {
    marginHorizontal: layout.screenHorizontalPadding,
    alignSelf: 'stretch',
  },
  cardFlush: {
    alignSelf: 'stretch',
  },
  pressed: {
    opacity: 0.88,
  },
  /**
   * Card chrome on a normal View. Left border width/color set inline to the
   * type rail (5px green/red/grey) so it shares this borderRadius curve.
   * Other sides keep the thin custom card stroke.
   */
  cardShell: {
    borderRadius: radii.md,
    overflow: 'hidden',
    borderTopWidth: 1.5,
    borderRightWidth: 1.5,
    borderBottomWidth: 1.5,
    borderColor: cardGradients.custom.borderColor,
  },
  cardShellFooterAttached: {
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    borderBottomWidth: 0,
  },
  /** Bottom-right card marks — in-flow row so remarks and icons never overlap. */
  marksRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: space[8],
    paddingBottom: space[8],
  },
  mark: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space[10],
    paddingVertical: space[10],
    // L/R set inline via contentPaddingHorizontal (default space[10]).
  },
  story: {
    flex: 1,
    minWidth: 0,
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
  accountPillArchived: {
    backgroundColor: moneyFlow.transfer.soft,
    borderColor: moneyFlow.transfer.border,
  },
  /** Same type as SMS inbox — `textStyles.accountNamePill`. */
  accountGlyph: {
    fontSize: textStyles.accountNamePill.fontSize,
    lineHeight: textStyles.accountNamePill.fontSize + 2,
  },
  accountPillText: {
    ...textStyles.accountNamePill,
    color: colors.onPrimaryLabel,
    flexShrink: 1,
  },
  accountPillTextArchived: {
    color: colors.textMuted,
  },
  accountArrow: {
    ...textStyles.accountNamePill,
    color: colors.onPrimaryLabel,
    flexShrink: 0,
  },
  /**
   * Date under amount — profile format + weekday (formatIsoForDisplay).
   * Same brightness as remarks (`Subtext` / textSoft) so it reads clearly.
   */
  dateLabel: {
    fontFamily: fonts.medium,
    fontSize: fontSize.xs,
    lineHeight: fontSize.xs + 3,
    color: colors.textSoft,
    textAlign: 'right',
    marginTop: 1,
    maxWidth: 130,
    alignSelf: 'flex-end',
  },
  cashbackAmt: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xs,
    lineHeight: fontSize.xs + 3,
    textAlign: 'right',
    marginTop: 1,
    alignSelf: 'flex-end',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'nowrap',
    minWidth: 0,
    flexShrink: 1,
    // Room for descenders (g/y) — tight lineHeight was clipping bottoms.
    paddingVertical: 1,
  },
  titlePart: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[4],
    flexShrink: 1,
    minWidth: 0,
  },
  masterGlyph: {
    fontSize: fontSize.lg,
    lineHeight: fontSize.lg + 2,
  },
  titleSep: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
    lineHeight: fontSize.body + 4,
    color: colors.textMuted,
    flexShrink: 0,
  },
  transferArrow: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
    lineHeight: fontSize.body + 4,
    color: colors.primaryInk,
    flexShrink: 0,
    marginHorizontal: space[4],
  },
  transferDirection: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
    lineHeight: fontSize.body + 4,
    color: colors.textSoft,
    flexShrink: 0,
    marginRight: space[4],
  },
  title: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
    color: colors.textPrimary,
    // body + 2 was clipping descenders on Android with numberOfLines={1}.
    lineHeight: fontSize.body + 4,
    flexShrink: 1,
    ...(Platform.OS === 'android' ? { includeFontPadding: false } : null),
  },
  titleArchived: {
    color: colors.textMuted,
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
    maxWidth: 140,
    borderWidth: 1,
  },
  pillPayee: {
    backgroundColor: colors.whiteA05,
    borderColor: colors.strokeStrong,
  },
  pillMode: {
    backgroundColor: colors.whiteA05,
    borderColor: colors.strokeStrong,
  },
  pillTag: {
    backgroundColor: colors.primaryA08,
    borderColor: colors.primaryGlow,
  },
  pillLabel: {
    fontFamily: fonts.medium,
    fontSize: fontSize['2xs'],
    color: colors.textSoft,
  },
  pillLabelTag: {
    color: colors.primaryInk,
  },
  notes: {
    marginTop: space[2],
  },
  /**
   * Amount (+ balance / source icon) — width follows content with a floor.
   * No % max: left story (cat/sub, chips, remarks) takes remaining row width.
   * Global lists (no balance, tiny source icon) stay tight; ledger can grow
   * for amount + running-balance caption.
   */
  amountCol: {
    alignItems: 'flex-end',
    alignSelf: 'flex-start',
    flexGrow: 0,
    flexShrink: 0,
    minWidth: 80,
    paddingTop: space[2],
  },
  amount: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
    textAlign: 'right',
  },
  balance: {
    ...textStyles.runningBalance,
    marginTop: space[2],
  },
});
