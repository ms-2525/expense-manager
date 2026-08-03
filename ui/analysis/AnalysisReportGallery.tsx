import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { AppPressable } from '@/ui/components/AppPressable';
import { GradientSurface } from '@/ui/components/GradientSurface';
import { Subtext } from '@/ui/components/Subtext';
import {
  colors,
  fonts,
  fontSize,
  moneyFlow,
  radii,
  space,
  textStyles,
} from '@/ui/theme/tokens';

import {
  ANALYSIS_REPORTS,
  type AnalysisReportId,
} from './analysisReports';

type Props = {
  openReport: (id: AnalysisReportId) => void;
};

/** Soft accent wells so the gallery is easier to scan. */
const GALLERY_ACCENT: Record<AnalysisReportId, string> = {
  categories: colors.primarySoft,
  trends: moneyFlow.income.soft,
  accounts: colors.accentBlueSoft,
  tags: colors.accentPurpleSoft,
  payees: colors.accentOrangeSoft,
  modes: colors.accentGreenSoft,
  top: moneyFlow.expense.soft,
  cashflow: colors.primarySoft,
  transfers: moneyFlow.transfer.soft,
  compare: colors.accentPurpleSoft,
};

export function AnalysisReportGallery({ openReport }: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>Reports</Text>
      <Subtext>Open a focused view of your transaction data</Subtext>
      <View style={styles.gallery}>
        {ANALYSIS_REPORTS.map((r) => (
          <AppPressable
            key={r.id}
            accessibilityRole="button"
            accessibilityLabel={r.title}
            onPress={() => openReport(r.id)}
          >
            <GradientSurface variant="custom" borderRadius={radii.md} style={styles.card}>
              <View style={styles.cardInner}>
                <View
                  style={[
                    styles.iconWell,
                    { backgroundColor: GALLERY_ACCENT[r.id] ?? colors.primarySoft },
                  ]}
                >
                  <Text style={styles.icon}>{r.icon}</Text>
                </View>
                <View style={styles.cardMeta}>
                  <Text style={styles.cardTitle}>{r.title}</Text>
                  <Subtext>{r.desc}</Subtext>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
              </View>
            </GradientSurface>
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
