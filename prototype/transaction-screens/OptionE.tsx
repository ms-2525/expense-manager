/**
 * Option E — Soft floating cards (Monzo / consumer-finance feel).
 */

import { type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  colors,
  fonts,
  fontSize,
  moneyFlow,
  radii,
  space,
} from '@/ui/theme/tokens';

import {
  flowFor,
  ProtoScroll,
  PrototypeShell,
  TagWrap,
  TypePills,
  usePrototypeMode,
  WrapValue,
  shared,
} from './shared';

function FloatCard({
  emoji,
  title,
  children,
  tint,
}: {
  emoji: string;
  title: string;
  children: ReactNode;
  tint?: string;
}) {
  return (
    <View style={[e.card, tint ? { borderColor: tint } : null]}>
      <View style={e.cardHead}>
        <Text style={e.emoji}>{emoji}</Text>
        <Text style={e.cardTitle}>{title}</Text>
      </View>
      <View style={e.cardBody}>{children}</View>
    </View>
  );
}

function Line({
  label,
  value,
  color,
}: {
  label: string;
  value: string;
  color?: string;
}) {
  return (
    <View style={e.line}>
      <Text style={e.lineLabel}>{label}</Text>
      <WrapValue style={color ? { color } : undefined}>{value}</WrapValue>
    </View>
  );
}

export function OptionE() {
  const { mode, sample, isReadOnly, showFooter, ModeBar } = usePrototypeMode();
  const flow = flowFor(sample);
  const amount = sample.amountLabel
    ? `${sample.currencySymbol}${sample.amountLabel}`
    : '';

  return (
    <PrototypeShell
      tint={flow.screenTint}
      showFooter={showFooter}
      showDelete={mode === 'edit'}
      footerVariant="thirds"
    >
      <ProtoScroll showFooter={showFooter} footerVariant="thirds">
        <ModeBar />
        <Text style={shared.note}>
          E · Floating cards + equal-thirds dock (full-width slots, solid Save
          cell). Switch to Edit/Add to compare.
        </Text>

        <View style={[e.amountCard, { borderColor: flow.border }]}>
          <View
            pointerEvents="none"
            style={[e.amountWash, { backgroundColor: flow.soft }]}
          />
          <Text style={e.amountId}>{sample.displayId}</Text>
          <Text style={[e.amountBig, { color: flow.solid }]}>{amount || '—'}</Text>
          {sample.cashbackLabel ? (
            <View style={e.cashPill}>
              <Text style={e.cashPillText}>
                {sample.cashbackLabel} cashback · {sample.cashbackAmountLabel}
              </Text>
            </View>
          ) : null}
          <View style={{ height: space[10] }} />
          <TypePills type={sample.type} readOnly={isReadOnly} />
        </View>

        <FloatCard emoji="📅" title="When" tint={colors.strokeStrong}>
          <Line label="Date" value={sample.dateLabel} />
          <Line label="Time" value={sample.timeLabel} />
        </FloatCard>

        <FloatCard emoji="💳" title="Account & mode" tint={colors.strokeStrong}>
          <Line label="Account" value={sample.accountLabel} />
          <Line label="Payment mode" value={sample.paymentModeLabel} />
          <Line label={sample.payeeFieldTitle} value={sample.payeeLabel} />
        </FloatCard>

        <FloatCard emoji="🏷️" title="Category" tint={colors.strokeStrong}>
          <Line label="Category" value={sample.categoryLabel} />
          <Line label="Subcategory" value={sample.subcategoryLabel} />
          <View style={e.line}>
            <Text style={e.lineLabel}>Tags</Text>
            <TagWrap tags={sample.tags} />
          </View>
        </FloatCard>

        <FloatCard emoji="📝" title="Notes & links" tint={colors.strokeStrong}>
          <Line label="Linked" value={sample.linkedLabel ?? ''} />
          <Line label="Remarks" value={sample.remarks} />
          <Line
            label="Reconciled"
            value={sample.reconciled ? 'Yes' : 'No'}
          />
        </FloatCard>

        {sample.smsSnippet ? (
          <FloatCard emoji="💬" title="Attached SMS" tint="rgba(192, 132, 252, 0.4)">
            <Text style={shared.bannerText}>{sample.smsSnippet}</Text>
          </FloatCard>
        ) : null}
      </ProtoScroll>
    </PrototypeShell>
  );
}

const e = StyleSheet.create({
  amountCard: {
    borderRadius: radii.card,
    borderWidth: 1.5,
    backgroundColor: colors.surface,
    padding: space[16],
    marginBottom: space[14],
    overflow: 'hidden',
    alignItems: 'center',
  },
  amountWash: {
    ...StyleSheet.absoluteFill,
  },
  amountId: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    marginBottom: space[4],
  },
  amountBig: {
    fontFamily: fonts.extrabold,
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  cashPill: {
    marginTop: space[8],
    borderRadius: radii.pill,
    backgroundColor: colors.successSoft,
    borderWidth: 1,
    borderColor: moneyFlow.income.border,
    paddingHorizontal: space[12],
    paddingVertical: space[4],
  },
  cashPillText: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.moneyPositive,
  },
  card: {
    borderRadius: radii.card,
    borderWidth: 1,
    backgroundColor: 'rgba(10, 31, 61, 0.85)',
    padding: space[14],
    marginBottom: space[12],
    // soft “float”
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    marginBottom: space[12],
  },
  emoji: {
    fontSize: fontSize.emoji,
  },
  cardTitle: {
    fontFamily: fonts.bold,
    fontSize: fontSize.body,
    color: colors.textPrimary,
    flex: 1,
  },
  cardBody: {
    gap: space[14],
  },
  line: {
    gap: space[4],
  },
  lineLabel: {
    fontFamily: fonts.bold,
    fontSize: fontSize['2xs'],
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: colors.textMuted,
  },
});
