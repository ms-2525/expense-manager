/**
 * Analysis hub report gallery (Variant A) — title + description only (no amounts).
 */

import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { AppPressable } from '@/ui/components/AppPressable';
import { Subtext } from '@/ui/components/Subtext';
import {
  colors,
  fonts,
  fontSize,
  iconSize,
  moneyFlow,
  radii,
  space,
  textStyles,
} from '@/ui/theme/tokens';

import { analysisPanelStyles } from './analysisPanelStyles';
import {
  ANALYSIS_HUB_GALLERY,
  type AnalysisReportId,
} from './analysisReports';

type Props = {
  openReport: (id: AnalysisReportId) => void;
};

/** Soft accent wells so the gallery is easier to scan. */
export const ANALYSIS_REPORT_GALLERY_ACCENT: Partial<
  Record<AnalysisReportId, string>
> = {
  categories: colors.primarySoft,
  cashflow: colors.primarySoft,
  tags: colors.accentPurpleSoft,
  payees: colors.accentOrangeSoft,
  modes: colors.accentGreenSoft,
  top: moneyFlow.expense.soft,
  compare: colors.accentPurpleSoft,
  cashback: moneyFlow.income.soft,
  'cashback-rates': moneyFlow.income.soft,
};

export function AnalysisReportGallery({ openReport }: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>Reports</Text>
      <Subtext>Open a focused view of your transaction data</Subtext>
      <View style={styles.gallery}>
        {ANALYSIS_HUB_GALLERY.map((r) => (
          <AppPressable
            key={r.id}
            accessibilityRole="button"
            accessibilityLabel={r.title}
            onPress={() => openReport(r.id)}
          >
            <View style={[analysisPanelStyles.panel, styles.card]}>
              <View style={styles.cardInner}>
                <View
                  style={[
                    styles.iconWell,
                    { backgroundColor: ANALYSIS_REPORT_GALLERY_ACCENT[r.id] ?? colors.primarySoft },
                  ]}
                >
                  <Text style={styles.icon}>{r.icon}</Text>
                </View>
                <View style={styles.cardMeta}>
                  <Text style={styles.cardTitle}>{r.title}</Text>
                  <Subtext>{r.desc}</Subtext>
                </View>
                <Ionicons name="chevron-forward" size={iconSize.chevron} color={colors.textMuted} />
              </View>
            </View>
          </AppPressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingTop: space[4],
    marginTop: space[8],
    marginBottom: space[8],
  },
  sectionTitle: { ...textStyles.titleAboveSubtext },
  gallery: { marginTop: space[6], gap: space[6] },
  card: { paddingVertical: space[12], paddingHorizontal: space[10] },
  cardInner: { flexDirection: 'row', alignItems: 'center', gap: space[10] },
  iconWell: {
    width: 40,
    height: 40,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: { fontSize: fontSize['2xl'], color: colors.textPrimary },
  cardMeta: { flex: 1 },
  cardTitle: {
    ...textStyles.titleAboveSubtext,
    fontFamily: fonts.bold,
  },
});
