import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { REPORT_GALLERY, useAnalysis, type AnalysisReportId } from './useAnalysis';
import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';
import { AppPressable } from '@/ui/components/AppPressable';

type Props = {
  openReport: ReturnType<typeof useAnalysis>['openReport'];
};

export function AnalysisReportGallery({ openReport }: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.sectionLabel}>Reports</Text>
      <View style={styles.gallery}>
        {REPORT_GALLERY.map((report) => (
          <AppPressable
            key={report.id}
            style={styles.card}
            onPress={() => openReport(report.id as AnalysisReportId)}
          >
            <View style={styles.iconWell}>
              <Text style={styles.icon}>{report.icon}</Text>
            </View>
            <View style={styles.meta}>
              <Text style={styles.title}>{report.title}</Text>
              <Text style={styles.desc}>{report.desc}</Text>
            </View>
            <Text style={styles.chevron}>›</Text>
          </AppPressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: space[12],
    paddingTop: space[4],
  },
  sectionLabel: {
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: space[6],
    marginBottom: space[8],
  },
  gallery: {
    gap: space[8],
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.stroke,
    borderRadius: radii.card,
    padding: space[12],
    gap: space[12],
  },
  iconWell: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    fontSize: fontSize.lg,
    color: colors.textPrimary,
  },
  meta: {
    flex: 1,
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: fontSize.base,
    color: colors.textPrimary,
  },
  desc: {
    fontFamily: fonts.regular,
    fontSize: fontSize['2xs'],
    color: colors.textMuted,
    marginTop: 2,
  },
  chevron: {
    fontFamily: fonts.regular,
    fontSize: fontSize.lg,
    color: colors.textMuted,
  },
});
