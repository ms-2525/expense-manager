/**
 * Already-mapped section — one dashed shell, collapsed by default with the
 * live rule count. Expanded cards render inside the same box. Each field
 * compares independently: tick when the analysis still equals the live
 * value, otherwise the analysis value (mixed list when relevant) + the live
 * value + cross.
 */

import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import type { SmsMapping } from '../domain';
import { AppPressable } from '@/ui/components/AppPressable';
import {
  colors,
  fonts,
  fontSize,
  iconSize,
  radii,
  space,
} from '@/ui/theme/tokens';

import { SmsCountButton } from './SmsCountButton';
import { SmsFieldMixList } from './SmsFieldMixList';
import type { SmsMixItem, SmsNameLookup, SmsWordView } from './smsSuggestionsModel';

type RowProps = {
  view: SmsWordView;
  mappings: SmsMapping[];
  resolveName: SmsNameLookup;
  onOpenSms: () => void;
};

type CompareRowProps = {
  label: string;
  smsValue: string | null;
  liveValue: string | null;
  smsDisplay: string;
  liveDisplay: string;
  mix?: { items: SmsMixItem[]; title: string };
};

function CompareRow({
  label,
  smsValue,
  liveValue,
  smsDisplay,
  liveDisplay,
  mix,
}: CompareRowProps) {
  const matches = (smsValue ?? '') === (liveValue ?? '');
  return (
    <View style={styles.cmpRow}>
      <Text style={styles.cmpLabel}>{label}</Text>
      <View style={styles.cmpBody}>
        <Text style={styles.cmpValue}>
          {smsDisplay}
          {matches ? '  \u2713' : ''}
        </Text>
        {!matches && mix ? (
          <SmsFieldMixList items={mix.items} title={mix.title} />
        ) : null}
        {!matches ? (
          <Text style={styles.liveLine}>Live {liveDisplay}</Text>
        ) : null}
      </View>
      {!matches ? <Text style={styles.cross}>{'\u2715'}</Text> : null}
    </View>
  );
}

function MappedWordCard({ view, mappings, resolveName, onOpenSms }: RowProps) {
  const titleBase = view.word.word.toUpperCase();
  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <View style={styles.topStory}>
          <Text style={styles.word}>{titleBase}</Text>
          <Text style={styles.matches} numberOfLines={2}>
            {mappings.map((mapping) => mapping.match).join(' \u00b7 ')}
          </Text>
        </View>
        <SmsCountButton count={view.word.count} onPress={onOpenSms} />
      </View>

      {mappings.map((rule) => (
        <View key={rule.id} style={styles.rule}>
          <CompareRow
            label="Match"
            smsValue={view.word.match}
            liveValue={rule.match}
            smsDisplay={view.word.match}
            liveDisplay={rule.match}
          />
          <CompareRow
            label="Category"
            smsValue={view.word.wouldFill.categoryId}
            liveValue={rule.categoryId}
            smsDisplay={
              view.category.valueLabel ??
              (view.category.status === 'mixed' ? 'mixed' : '\u2014')
            }
            liveDisplay={rule.categoryId ? resolveName(rule.categoryId) : '\u2014'}
            mix={
              view.category.status === 'mixed'
                ? { items: view.category.mix, title: `Category \u00b7 ${titleBase}` }
                : undefined
            }
          />
          <CompareRow
            label="Subcategory"
            smsValue={view.word.wouldFill.subcategoryId}
            liveValue={rule.subcategoryId}
            smsDisplay={
              view.subcategory.valueLabel ??
              (view.subcategory.status === 'mixed' ? 'mixed' : '\u2014')
            }
            liveDisplay={
              rule.subcategoryId ? resolveName(rule.subcategoryId) : '\u2014'
            }
            mix={
              view.subcategory.status === 'mixed'
                ? {
                    items: view.subcategory.mix,
                    title: `Subcategory \u00b7 ${titleBase}`,
                  }
                : undefined
            }
          />
          <CompareRow
            label="Payee"
            smsValue={view.word.wouldFill.payeeId}
            liveValue={rule.payeeId}
            smsDisplay={
              view.payee.valueLabel ??
              (view.payee.status === 'mixed' ? 'mixed' : '\u2014')
            }
            liveDisplay={rule.payeeId ? resolveName(rule.payeeId) : '\u2014'}
            mix={
              view.payee.status === 'mixed'
                ? { items: view.payee.mix, title: `Payee \u00b7 ${titleBase}` }
                : undefined
            }
          />
        </View>
      ))}
    </View>
  );
}

type Props = {
  entries: { view: SmsWordView; mappings: SmsMapping[] }[];
  ruleCount: number;
  resolveName: SmsNameLookup;
  onOpenSms: (view: SmsWordView) => void;
};

export function SmsAlreadyMappedSection({
  entries,
  ruleCount,
  resolveName,
  onOpenSms,
}: Props) {
  const [open, setOpen] = useState(false);

  if (entries.length === 0) return null;

  return (
    <View style={styles.shell}>
      <AppPressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel="Already mapped"
        onPress={() => setOpen((value) => !value)}
        style={styles.header}
      >
        <View style={styles.headerLeft}>
          <Text style={styles.headerLabel}>Already mapped</Text>
          <Text style={styles.headerCount}>
            {ruleCount} {ruleCount === 1 ? 'rule' : 'rules'}
          </Text>
        </View>
        <Ionicons
          name={open ? 'chevron-up' : 'chevron-down'}
          size={iconSize.chevron}
          color={colors.textMuted}
        />
      </AppPressable>
      {open ? (
        <View style={styles.body}>
          {entries.map((entry) => (
            <MappedWordCard
              key={entry.view.word.word}
              view={entry.view}
              mappings={entry.mappings}
              resolveName={resolveName}
              onOpenSms={() => onOpenSms(entry.view)}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.strokeStrong,
    borderRadius: radii.md,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[8],
    paddingVertical: space[10],
    paddingHorizontal: space[12],
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    flex: 1,
    minWidth: 0,
  },
  headerLabel: {
    fontFamily: fonts.bold,
    fontSize: fontSize.base,
    color: colors.textPrimary,
  },
  headerCount: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
  body: {
    paddingHorizontal: space[10],
    paddingBottom: space[10],
    gap: space[10],
  },
  card: {
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    borderRadius: radii.sm,
    backgroundColor: colors.surface,
    padding: space[10],
    gap: space[8],
  },
  top: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: space[10],
  },
  topStory: {
    flex: 1,
    minWidth: 0,
  },
  word: {
    fontFamily: fonts.bold,
    fontSize: fontSize.md,
    color: colors.textPrimary,
  },
  matches: {
    marginTop: space[2],
    fontFamily: fonts.semibold,
    fontSize: fontSize.xs,
    color: colors.accentPurple,
  },
  rule: {
    gap: space[6],
  },
  cmpRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space[8],
  },
  cmpLabel: {
    width: 92,
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
  cmpBody: {
    flex: 1,
    minWidth: 0,
  },
  cmpValue: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textPrimary,
  },
  liveLine: {
    marginTop: space[2],
    fontFamily: fonts.medium,
    fontSize: fontSize.xs,
    color: colors.textMuted,
  },
  cross: {
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
    color: colors.moneyNegative,
  },
});
