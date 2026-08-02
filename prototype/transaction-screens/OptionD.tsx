/**
 * Option D — Sectioned journey: When → Money path → Classify → Extras.
 */

import { type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  colors,
  fonts,
  fontSize,
  radii,
  space,
} from '@/ui/theme/tokens';

import {
  AmountHero,
  FieldBlock,
  flowFor,
  ProtoScroll,
  PrototypeShell,
  TagWrap,
  TypePills,
  usePrototypeMode,
  shared,
} from './shared';

function Chapter({
  step,
  title,
  children,
}: {
  step: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <View style={d.chapter}>
      <View style={d.chapterHead}>
        <View style={d.stepBadge}>
          <Text style={d.stepText}>{step}</Text>
        </View>
        <Text style={d.chapterTitle}>{title}</Text>
      </View>
      <View style={d.chapterBody}>{children}</View>
    </View>
  );
}

export function OptionD() {
  const { mode, sample, isReadOnly, showFooter, ModeBar } = usePrototypeMode();
  const flow = flowFor(sample);

  return (
    <PrototypeShell
      tint={flow.screenTint}
      showFooter={showFooter}
      showDelete={mode === 'edit'}
      footerVariant="trailing"
    >
      <ProtoScroll showFooter={showFooter} footerVariant="trailing">
        <ModeBar />
        <Text style={shared.note}>
          D · Guided chapters + iOS trailing footer (Cancel left, solid Save
          right; Delete icon). Switch to Edit/Add to compare.
        </Text>

        <AmountHero sample={sample} compact />
        <TypePills type={sample.type} readOnly={isReadOnly} />
        <View style={{ height: space[12] }} />

        <Chapter step="1" title="When did it happen?">
          <FieldBlock label="Date" value={sample.dateLabel} required />
          <FieldBlock label="Time" value={sample.timeLabel} />
        </Chapter>

        <Chapter step="2" title="Where did the money go?">
          <FieldBlock label="Account" value={sample.accountLabel} required />
          <FieldBlock
            label="Amount"
            value={
              sample.amountLabel
                ? `${sample.currencySymbol}${sample.amountLabel}`
                : ''
            }
            required
          />
          <FieldBlock label="Payment mode" value={sample.paymentModeLabel} />
        </Chapter>

        <Chapter step="3" title="How should we classify it?">
          <FieldBlock label="Category" value={sample.categoryLabel} required />
          <FieldBlock label="Subcategory" value={sample.subcategoryLabel} />
          <FieldBlock label={sample.payeeFieldTitle} value={sample.payeeLabel} />
          <View style={shared.fieldBlock}>
            <Text style={shared.fieldLabel}>Tags</Text>
            <View style={shared.fieldWell}>
              <TagWrap tags={sample.tags} />
            </View>
          </View>
        </Chapter>

        <Chapter step="4" title="Anything else?">
          <FieldBlock
            label="Cashback"
            value={
              sample.cashbackLabel
                ? `${sample.cashbackLabel} · ${sample.cashbackAmountLabel}`
                : ''
            }
          />
          <FieldBlock label="Link" value={sample.linkedLabel ?? ''} />
          <FieldBlock label="Remarks" value={sample.remarks} />
          <FieldBlock
            label="Reconciled"
            value={sample.reconciled ? 'Yes' : 'No'}
          />
        </Chapter>

        {sample.smsSnippet ? (
          <View style={shared.banner}>
            <Text style={shared.bannerText}>{sample.smsSnippet}</Text>
          </View>
        ) : null}
      </ProtoScroll>
    </PrototypeShell>
  );
}

const d = StyleSheet.create({
  chapter: {
    marginBottom: space[16],
  },
  chapterHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[10],
    marginBottom: space[10],
  },
  stepBadge: {
    width: 28,
    height: 28,
    borderRadius: radii.pill,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: {
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
    color: colors.primaryBright,
  },
  chapterTitle: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
    color: colors.textPrimary,
    flex: 1,
    flexWrap: 'wrap',
  },
  chapterBody: {
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    borderLeftWidth: 3,
    borderLeftColor: colors.primary,
    backgroundColor: 'rgba(10, 31, 61, 0.65)',
    padding: space[12],
    gap: space[12],
  },
});
