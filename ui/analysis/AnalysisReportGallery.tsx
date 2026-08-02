import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';
import { GradientSurface } from '@/ui/components/GradientSurface';
import { Subtext } from '@/ui/components/Subtext';
import { MotionView } from '@/ui/motion';
import { REPORT_GALLERY, type AnalysisReportId } from './useAnalysis';
import { colors, fonts, fontSize, radii, space, textStyles } from '@/ui/theme/tokens';

type Props = {
  openReport: (id: AnalysisReportId) => void;
};

export function AnalysisReportGallery({ openReport }: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>Reports</Text>
      <Subtext>Open a focused view of your transaction data</Subtext>
      <View style={styles.gallery}>
        {REPORT_GALLERY.map((r, i) => (
          <MotionView key={r.id} index={i}>
            <AppPressable onPress={() => openReport(r.id as AnalysisReportId)}>
              <GradientSurface variant="custom" borderRadius={radii.md} style={styles.card}>
                <View style={styles.cardInner}>
                  <View style={styles.iconWell}>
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
          </MotionView>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: space[12], paddingTop: space[4], marginTop: space[8] },
  sectionTitle: { ...textStyles.titleAboveSubtext },
  gallery: { marginTop: space[6], gap: space[6] },
  card: { paddingVertical: space[12], paddingHorizontal: space[10] },
  cardInner: { flexDirection: 'row', alignItems: 'center', gap: space[10] },
  iconWell: {
    width: 40, height: 40, borderRadius: 10,
    backgroundColor: colors.primarySoft,
    alignItems: 'center', justifyContent: 'center',
  },
  icon: { fontSize: fontSize['2xl'], color: colors.textPrimary },
  cardMeta: { flex: 1 },
  cardTitle: { ...textStyles.titleAboveSubtext },
});
