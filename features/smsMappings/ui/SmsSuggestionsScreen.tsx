/**
 * SMS suggestions — on-demand Analyse of saved SMS transactions against the
 * live mappings. Until Analyse runs the page stays empty; changing the
 * count clears results. Tickets: 04.
 */

import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { openAppDatabase } from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { Button } from '@/ui/components/Button';
import { EmptyState } from '@/ui/components/EmptyState';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import { Screen } from '@/ui/components/Screen';
import { SelectField } from '@/ui/components/SelectField';
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
import { useSoftRefreshLoading } from '@/ui/hooks/useSoftRefreshLoading';
import { useTransactionFormMasters } from '@/ui/hooks/useTransactionFormMasters';
import { listRefreshPaint } from '@/ui/presentation/listRefreshPaint';
import {
  colors,
  fonts,
  fontSize,
  layout,
  radii,
  settingsSectionAccents,
  space,
} from '@/ui/theme/tokens';

import { SMS_MAPPINGS_DEFAULT_MIN_COUNT, SMS_MAPPINGS_MIN_COUNT_OPTIONS } from '../config';
import { analyseSmsMappings, type SmsMappingAnalysis } from '../domain';
import {
  createSmsMapping,
  listSmsMappingAnalysisRows,
  listSmsMappings,
} from '../storage/store';
import { SmsAlreadyMappedSection } from './SmsAlreadyMappedSection';
import {
  SmsMappingEditorSheet,
  type SmsMappingDraft,
  type SmsMappingEditorSeed,
} from './SmsMappingEditorSheet';
import { SmsSuggestionCard } from './SmsSuggestionCard';
import { SmsSuggestionSmsSheet } from './SmsSuggestionSmsSheet';
import {
  buildSmsSuggestionsModel,
  type SmsNameLookup,
  type SmsWordView,
} from './smsSuggestionsModel';

export function SmsSuggestionsScreen() {
  const { userId } = useDataMode();
  const notice = useNoticeDialog();
  const { categories, subcategories, payees } = useTransactionFormMasters();

  const [mappingsCount, setMappingsCount] = useState(0);
  const [minCount, setMinCount] = useState<number>(SMS_MAPPINGS_DEFAULT_MIN_COUNT);
  const [analysis, setAnalysis] = useState<SmsMappingAnalysis | null>(null);
  const [analysedMin, setAnalysedMin] = useState<number | null>(null);
  const [analysing, setAnalysing] = useState(false);
  const { loading, setLoading, beginSoftLoad, markSoftPainted } =
    useSoftRefreshLoading();
  const [error, setError] = useState<string | null>(null);
  const [smsSheetView, setSmsSheetView] = useState<SmsWordView | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorSeed, setEditorSeed] = useState<SmsMappingEditorSeed | null>(null);
  const [saving, setSaving] = useState(false);

  const resolveName = useCallback<SmsNameLookup>(
    (id) =>
      categories.find((category) => category.id === id)?.name ??
      subcategories.find((subcategory) => subcategory.id === id)?.name ??
      payees.find((payee) => payee.id === id)?.name ??
      '—',
    [categories, subcategories, payees],
  );

  const load = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      setError('Profile not ready. Restart the app and try again.');
      return;
    }
    beginSoftLoad('sms-mappings-suggestions');
    setError(null);
    try {
      const db = await openAppDatabase();
      setMappingsCount((await listSmsMappings(db, userId)).length);
      markSoftPainted('sms-mappings-suggestions');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load mappings.');
    } finally {
      setLoading(false);
    }
  }, [userId, beginSoftLoad, markSoftPainted, setLoading]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const model = useMemo(
    () =>
      analysis ? buildSmsSuggestionsModel(analysis, resolveName) : null,
    [analysis, resolveName],
  );

  const paint = listRefreshPaint({
    loading,
    error,
    rowCount: mappingsCount,
  });

  async function runAnalyse() {
    if (!userId) return;
    setAnalysing(true);
    setError(null);
    try {
      const db = await openAppDatabase();
      const [rows, mappings] = await Promise.all([
        listSmsMappingAnalysisRows(db, userId),
        listSmsMappings(db, userId),
      ]);
      setMappingsCount(mappings.length);
      setAnalysis(analyseSmsMappings({ rows, mappings, minCount }));
      setAnalysedMin(minCount);
    } catch (e) {
      notice.showNotice(
        'Could not analyse',
        e instanceof Error ? e.message : 'Could not analyse saved SMS.',
      );
    } finally {
      setAnalysing(false);
    }
  }

  function handleMinCountChange(next: number) {
    setMinCount(next);
    setAnalysis(null);
    setAnalysedMin(null);
  }

  function openAddFrom(view: SmsWordView) {
    setEditorSeed({
      initialMatch: view.word.match,
      draft: {
        match: view.word.match,
        categoryId: view.word.wouldFill.categoryId,
        subcategoryId: view.word.wouldFill.subcategoryId,
        payeeId: view.word.wouldFill.payeeId,
      },
      fields: {
        category: view.category,
        subcategory: view.subcategory,
        payee: view.payee,
      },
    });
    setEditorOpen(true);
  }

  async function handleSave(draft: SmsMappingDraft) {
    if (!userId) throw new Error('Profile not ready.');
    setSaving(true);
    try {
      const db = await openAppDatabase();
      await createSmsMapping(db, userId, draft);
      setEditorOpen(false);
      setEditorSeed(null);
      if (analysis) {
        await runAnalyse();
      } else {
        await load();
      }
    } finally {
      setSaving(false);
    }
  }

  const countOptions = SMS_MAPPINGS_MIN_COUNT_OPTIONS.map((count) => ({
    value: String(count),
    label: `At least ${count} SMS`,
  }));

  return (
    <Screen edges={['left', 'right', 'bottom']}>
      {paint === 'loading' ? (
        <View style={styles.centered}>
          <LoadingSpinner />
        </View>
      ) : paint === 'error' ? (
        <View style={styles.centered}>
          <LoadErrorState
            title="Could not load SMS suggestions"
            body={error ?? 'Could not load SMS suggestions.'}
            onRetry={() => void load()}
          />
        </View>
      ) : (
        <>
          {error ? (
            <LoadErrorState
              title="Could not load mappings"
              body={error}
              onRetry={() => void load()}
            />
          ) : null}
          <ScrollView
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <SelectField
              label="Count of SMS"
              value={String(minCount)}
              options={countOptions}
              onChange={(next) => {
                if (next != null) handleMinCountChange(Number(next));
              }}
              sheetTitle="Count of SMS"
            />
            <Button
              label="Analyse"
              loading={analysing}
              disabled={analysing}
              onPress={() => void runAnalyse()}
            />

            {model && analysedMin != null ? (
              <>
                <View style={styles.summary}>
                  <Text style={styles.summaryKicker}>Summary</Text>
                  <Text style={styles.summaryTitle}>
                    Analysed {model.scanned} SMS already saved as transactions,
                    at least {analysedMin}.
                  </Text>
                  <Text style={styles.summarySub}>
                    {model.suggestions.length} new suggestion
                    {model.suggestions.length === 1 ? '' : 's'} ·{' '}
                    {model.ruleCount} already mapped.
                    {model.noMerchantWord > 0
                      ? ` ${model.noMerchantWord} SMS had no merchant word.`
                      : ''}
                  </Text>
                  {model.belowMinCount.length > 0 ? (
                    <Text style={styles.summaryHidden}>
                      Below {analysedMin} SMS:{' '}
                      {model.belowMinCount
                        .map(
                          (view) =>
                            `${view.word.word.toUpperCase()} (${view.word.count})`,
                        )
                        .join(' · ')}
                    </Text>
                  ) : null}
                </View>

                <SmsAlreadyMappedSection
                  entries={model.mapped}
                  ruleCount={model.ruleCount}
                  resolveName={resolveName}
                  onOpenSms={(view) => setSmsSheetView(view)}
                />

                <View style={styles.sectionSplit}>
                  <View style={styles.sectionLine} />
                  <Text style={styles.sectionTitle}>Suggestions</Text>
                  <View style={styles.sectionLine} />
                </View>

                {model.suggestions.length > 0 ? (
                  model.suggestions.map((view) => (
                    <SmsSuggestionCard
                      key={view.word.word}
                      view={view}
                      onOpenSms={() => setSmsSheetView(view)}
                      onAdd={() => openAddFrom(view)}
                    />
                  ))
                ) : (
                  <EmptyState
                    icon="sparkles-outline"
                    title="No new suggestions"
                    body="Every qualifying word is already mapped, or none reached this count."
                  />
                )}
              </>
            ) : (
              <EmptyState
                icon="sparkles-outline"
                title="Nothing analysed yet"
                body="Choose how many matching SMS, then tap Analyse. Suggestions stay off until then."
              />
            )}
          </ScrollView>
        </>
      )}

      <SmsSuggestionSmsSheet
        visible={smsSheetView != null}
        view={smsSheetView}
        resolveName={resolveName}
        onDismiss={() => setSmsSheetView(null)}
      />

      <SmsMappingEditorSheet
        visible={editorOpen}
        editing={null}
        seed={editorSeed}
        categories={categories}
        subcategories={subcategories}
        payees={payees}
        saving={saving}
        onDismiss={() => {
          if (saving) return;
          setEditorOpen(false);
          setEditorSeed(null);
        }}
        onSave={handleSave}
      />
      {notice.noticeDialog}
    </Screen>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    gap: space[12],
    paddingBottom: layout.screenBottomPadding,
  },
  summary: {
    borderWidth: 1.5,
    borderColor: settingsSectionAccents.intelligence.border,
    backgroundColor: settingsSectionAccents.intelligence.soft,
    borderRadius: radii.md,
    paddingVertical: space[12],
    paddingHorizontal: space[12],
    gap: space[4],
  },
  summaryKicker: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xs,
    color: settingsSectionAccents.intelligence.solid,
    textTransform: 'uppercase',
  },
  summaryTitle: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.base,
    color: colors.textPrimary,
  },
  summarySub: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.textSoft,
  },
  summaryHidden: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.btnWarningLabel,
  },
  sectionSplit: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[10],
  },
  sectionLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.strokeStrong,
  },
  sectionTitle: {
    fontFamily: fonts.bold,
    fontSize: fontSize.base,
    color: colors.textSoft,
    textAlign: 'center',
  },
});
