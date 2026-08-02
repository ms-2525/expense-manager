/**
 * Option B — Definition stack: every field is label-above + full-width wrap.
 * No half-width columns that squeeze long master names.
 */

import { StyleSheet, Text, View } from 'react-native';

import {
  colors,
  fonts,
  fontSize,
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

function DefRow({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: string;
}) {
  return (
    <View style={b.row}>
      <Text style={b.label}>{label}</Text>
      <WrapValue style={accent ? { color: accent } : undefined}>
        {value}
      </WrapValue>
    </View>
  );
}

export function OptionB() {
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
      footerVariant="dual"
    >
      <ProtoScroll showFooter={showFooter} footerVariant="dual">
        <ModeBar />
        <Text style={shared.note}>
          B · Definition list + dual-action footer (50/50 Cancel|Save; Delete as
          quiet text under). Switch to Edit/Add to compare.
        </Text>

        <TypePills type={sample.type} readOnly={isReadOnly} />

        <View style={b.sheet}>
          <DefRow label="Reference" value={sample.displayId} />
          <View style={b.rule} />
          <DefRow label="Amount" value={amount} accent={flow.solid} />
          <View style={b.rule} />
          <DefRow label="Date" value={sample.dateLabel} />
          <View style={b.rule} />
          <DefRow label="Time" value={sample.timeLabel} />
          <View style={b.rule} />
          <DefRow label="Account" value={sample.accountLabel} />
          <View style={b.rule} />
          <DefRow label="Category" value={sample.categoryLabel} />
          <View style={b.rule} />
          <DefRow label="Subcategory" value={sample.subcategoryLabel} />
          <View style={b.rule} />
          <DefRow label="Payment mode" value={sample.paymentModeLabel} />
          <View style={b.rule} />
          <DefRow label={sample.payeeFieldTitle} value={sample.payeeLabel} />
          <View style={b.rule} />
          <View style={b.row}>
            <Text style={b.label}>Tags</Text>
            <TagWrap tags={sample.tags} />
          </View>
          <View style={b.rule} />
          <DefRow
            label="Cashback"
            value={
              sample.cashbackLabel
                ? `${sample.cashbackLabel} (${sample.cashbackAmountLabel})`
                : ''
            }
            accent={colors.moneyPositive}
          />
          <View style={b.rule} />
          <DefRow label="Linked transaction" value={sample.linkedLabel ?? ''} />
          <View style={b.rule} />
          <DefRow label="Remarks" value={sample.remarks} />
          <View style={b.rule} />
          <DefRow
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

const b = StyleSheet.create({
  sheet: {
    marginTop: space[12],
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    backgroundColor: 'rgba(10, 31, 61, 0.78)',
    paddingHorizontal: space[14],
    paddingVertical: space[4],
    marginBottom: space[12],
  },
  row: {
    paddingVertical: space[12],
    gap: space[4],
  },
  label: {
    fontFamily: fonts.bold,
    fontSize: fontSize['2xs'],
    letterSpacing: 0.7,
    textTransform: 'uppercase',
    color: colors.textMuted,
  },
  rule: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.strokeStrong,
  },
});
