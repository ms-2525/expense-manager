/**
 * Account ledger / global recent row — Option E split layout inside a bordered
 * surface card (Ivy-inspired separation: each txn reads as its own block).
 */

import { Feather, Ionicons } from '@expo/vector-icons';
import { memo } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';

import {
  formatMoneyMinor,
  formatRunningBalanceCaption,
  formatSignedMoneyMinor,
  type AmountDisplayFormat,
} from '@/domain/money';
import type { TransactionType } from '@/domain/transactions';
import type { TransactionStatus } from '@/storage/local';
import {
  isGlobalTransferAmountNeutral,
  moneyColorRoleForSigned,
  type MoneyColorRole,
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
  /** Source status for icon-only marker under amount (manual = omit). */
  status?: TransactionStatus | null;
  /** When true, thin reconciled mark sits on the right edge next to the amount. */
  isReconciled?: boolean;
};

/** Income / expense / transfer rail on the card’s outer left edge. */
const TYPE_RAIL_WIDTH = 5;

/**
 * Reconciled mark — absolute on the card shell (no layout shift).
 * Width = half of row paddingRight (space[10] → 5). Height ≈ 25% of card.
 * Top-right so it sits beside the amount; square; darker green + glow.
 */
const RECONCILED_MARK_WIDTH = space[10] / 2;
const RECONCILED_MARK_COLOR = '#157a3d';
const RECONCILED_MARK_GLOW = 'rgba(21, 122, 61, 0.85)';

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
  /**
   * Account ledger shows running balance; multi-account lists hide it.
   * When hidden, transfer amounts are absolute + muted gray (no +/−) — a
   * transfer is + for one account and − for the other.
   */
  showRunningBalance?: boolean;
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
};

function moneyColor(role: MoneyColorRole): string {
  if (role === 'positive') return colors.moneyPositive;
  if (role === 'negative') return colors.moneyNegative;
  return colors.textPrimary;
}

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
  showRunningBalance = true,
  applyScreenInset = true,
  footerAttached = false,
}: TransactionLedgerCardProps) {
  // Multi-account lists omit running balance → global transfer presentation.
  const listScope = showRunningBalance ? 'account' : 'global';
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
    ? '#b6c0d4'
    : moneyColor(moneyColorRoleForSigned(amount.minor));
  const balanceCaption =
    showRunningBalance && line.balanceAfterMinor != null
      ? formatRunningBalanceCaption(
          line.balanceAfterMinor,
          currencySymbol,
          amountDisplayFormat,
        )
      : null;

  const flow =
    line.type === 'income'
      ? moneyFlow.income
      : line.type === 'expense'
        ? moneyFlow.expense
        : moneyFlow.transfer;

  const kind = ledgerKindLabel(line.type as TransactionType);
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
          {line.isReconciled ? (
            <View
              pointerEvents="none"
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={styles.reconciledMark}
            />
          ) : null}
          <GradientSurface
            variant="custom"
            borderRadius={0}
            borderWidth={0}
          >
            <View style={styles.row}>
              <View style={styles.story}>
                <View style={styles.kindRow}>
                  <Text style={[styles.kind, { color: flow.solid }]}>
                    {kind}
                  </Text>
                  {showAccount ? (
                    <View style={styles.accountPill}>
                      {fromEmoji ? (
                        <LeadingEmoji
                          emoji={fromEmoji}
                          style={styles.accountGlyph}
                        />
                      ) : null}
                      <Text style={styles.accountPillText} numberOfLines={1}>
                        {fromName}
                      </Text>
                      {toName ? (
                        <>
                          <Text style={styles.accountArrow}>→</Text>
                          {toEmoji ? (
                            <LeadingEmoji
                              emoji={toEmoji}
                              style={styles.accountGlyph}
                            />
                          ) : null}
                          <Text
                            style={styles.accountPillText}
                            numberOfLines={1}
                          >
                            {toName}
                          </Text>
                        </>
                      ) : null}
                    </View>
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
                      <Text style={styles.title} numberOfLines={1}>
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
                      <Text style={styles.title} numberOfLines={1}>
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
                      <Text style={styles.title} numberOfLines={1}>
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
                    {pills.map((pill) => (
                      <View
                        key={pill.key}
                        style={[
                          styles.pill,
                          pill.variant === 'payee' && styles.pillPayee,
                          pill.variant === 'mode' && styles.pillMode,
                          pill.variant === 'cashback' && styles.pillCashback,
                        ]}
                      >
                        <Text
                          style={[
                            styles.pillLabel,
                            pill.variant === 'cashback' &&
                              styles.pillLabelCashback,
                          ]}
                          numberOfLines={1}
                        >
                          {pill.label}
                        </Text>
                      </View>
                    ))}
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
                {sourceIcon ? (
                  <View
                    style={styles.sourceIcon}
                    accessible
                    accessibilityLabel={sourceIcon.accessibilityLabel}
                  >
                    {sourceIcon.library === 'feather' ? (
                      <Feather
                        name={sourceIcon.name}
                        size={TRANSACTION_SOURCE_ICON_SIZE}
                        color={colors.textMuted}
                      />
                    ) : (
                      <Ionicons
                        name={sourceIcon.name}
                        size={TRANSACTION_SOURCE_ICON_SIZE}
                        color={colors.textMuted}
                      />
                    )}
                  </View>
                ) : null}
              </View>
            </View>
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
  /**
   * Top-right reconciled stub — absolute so card content never moves.
   * Outer right edge (inside border); beside the amount; width = half padding.
   * Glow via shadow (iOS) + elevation (Android).
   */
  reconciledMark: {
    position: 'absolute',
    right: 0,
    // Align with amount band (row top padding) so the figure sits mid-mark.
    top: space[10],
    width: RECONCILED_MARK_WIDTH,
    height: '25%',
    backgroundColor: RECONCILED_MARK_COLOR,
    borderRadius: 0,
    zIndex: 1,
    shadowColor: RECONCILED_MARK_GLOW,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 6,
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
  accountArrow: {
    fontFamily: fonts.extrabold,
    fontSize: fontSize['2xs'],
    color: colors.primaryBright,
    flexShrink: 0,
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
    color: colors.primaryBright,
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
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderColor: colors.strokeStrong,
  },
  pillMode: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderColor: colors.strokeStrong,
  },
  pillCashback: {
    backgroundColor: 'rgba(201,173,85,0.14)',
    borderColor: 'rgba(201,173,85,0.42)',
  },
  pillLabel: {
    fontFamily: fonts.medium,
    fontSize: fontSize['2xs'],
    color: colors.textSoft,
  },
  pillLabelCashback: {
    color: colors.btnWarningLabel,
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
  sourceIcon: {
    marginTop: space[6],
    opacity: 0.92,
  },
});
