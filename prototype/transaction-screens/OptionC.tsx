/**
 * Option C — Sticky amount + type bar; body scrolls as soft wells.
 */

import { StyleSheet, Text, View } from 'react-native';

import {
  colors,
  fonts,
  fontSize,
  layout,
  radii,
  space,
} from '@/ui/theme/tokens';

import {
  FieldBlock,
  flowFor,
  ProtoScroll,
  PrototypeShell,
  TagWrap,
  TypePills,
  usePrototypeMode,
  shared,
} from './shared';

export function OptionC() {
  const { mode, sample, isReadOnly, showFooter, ModeBar } = usePrototypeMode();
  const flow = flowFor(sample);
  const amount = sample.amountLabel
    ? `${sample.currencySymbol}${sample.amountLabel}`
    : `${sample.currencySymbol}0`;

  return (
    <PrototypeShell
      tint={flow.screenTint}
      showFooter={showFooter}
      showDelete={mode === 'edit'}
      footerVariant="stack"
    >
      <View style={c.sticky}>
        <ModeBar />
        <Text style={[shared.note, { marginBottom: space[6] }]}>
          C · Sticky amount + stacked footer (full-width Save; Cancel/Delete
          secondary row). Switch to Edit/Add to compare.
        </Text>
        <Text style={c.ref}>{sample.displayId}</Text>
        <Text style={[c.amount, { color: flow.solid }]}>{amount}</Text>
        {sample.cashbackAmountLabel ? (
          <Text style={c.cash}>
            Cashback {sample.cashbackLabel} · {sample.cashbackAmountLabel}
          </Text>
        ) : null}
        <View style={{ height: space[8] }} />
        <TypePills type={sample.type} readOnly={isReadOnly} />
      </View>

      <ProtoScroll
        showFooter={showFooter}
        footerVariant="stack"
        contentStyle={{ paddingTop: space[4] }}
      >
        <View style={c.well}>
          <FieldBlock label="Date" value={sample.dateLabel} required />
          <FieldBlock label="Time" value={sample.timeLabel} />
        </View>
        <View style={c.well}>
          <FieldBlock label="Account" value={sample.accountLabel} required />
          <FieldBlock label="Category" value={sample.categoryLabel} required />
          <FieldBlock label="Subcategory" value={sample.subcategoryLabel} />
        </View>
        <View style={c.well}>
          <FieldBlock label="Payment mode" value={sample.paymentModeLabel} />
          <FieldBlock label={sample.payeeFieldTitle} value={sample.payeeLabel} />
          <View style={shared.fieldBlock}>
            <Text style={shared.fieldLabel}>Tags</Text>
            <View style={shared.fieldWell}>
              <TagWrap tags={sample.tags} />
            </View>
          </View>
        </View>
        <View style={c.well}>
          <FieldBlock label="Link" value={sample.linkedLabel ?? ''} />
          <FieldBlock label="Remarks" value={sample.remarks} />
          <FieldBlock
            label="Reconciled"
            value={sample.reconciled ? 'Yes' : 'No'}
          />
        </View>
        {sample.smsSnippet ? (
          <View style={shared.banner}>
            <Text style={shared.bannerText}>{sample.smsSnippet}</Text>
          </View>
        ) : null}
      </ProtoScroll>
    </PrototypeShell>
  );
}

const c = StyleSheet.create({
  sticky: {
    paddingHorizontal: layout.screenHorizontalPadding,
    paddingTop: space[8],
    paddingBottom: space[12],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.strokeStrong,
    backgroundColor: 'rgba(0, 8, 20, 0.55)',
  },
  ref: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    textAlign: 'center',
  },
  amount: {
    fontFamily: fonts.extrabold,
    fontSize: 32,
    lineHeight: 38,
    textAlign: 'center',
    letterSpacing: -0.4,
  },
  cash: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.moneyPositive,
    textAlign: 'center',
    marginTop: space[2],
  },
  well: {
    borderRadius: radii.card,
    backgroundColor: 'rgba(10, 31, 61, 0.55)',
    borderWidth: 1,
    borderColor: colors.stroke,
    padding: space[12],
    marginBottom: space[10],
    gap: space[12],
  },
});
