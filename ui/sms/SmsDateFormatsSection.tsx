import { StyleSheet, Text, View } from 'react-native';

import {
  SMS_DATE_FORMAT_EXAMPLE_LABEL,
  SMS_DATE_FORMAT_GROUPS,
  SMS_DATE_STORAGE_EXAMPLE,
} from '@/domain/sms/supportedDateFormats';
import { SettingsDivider } from '@/ui/components/SettingsList';
import {
  SmsKeywordChipWell,
  SmsStaticChip,
} from '@/ui/sms/SmsKeywordChips';
import { smsHelperText } from '@/ui/sms/smsHelperStyles';
import { SmsTitleWithCount } from '@/ui/sms/SmsTitleWithCount';
import { colors, space } from '@/ui/theme/tokens';

const exampleCount = SMS_DATE_FORMAT_GROUPS.reduce(
  (sum, group) => sum + group.examples.length,
  0,
);

export function SmsDateFormatsSection() {
  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <SmsTitleWithCount
          title="Date formats recognized"
          count={exampleCount}
          style={styles.headerTitle}
        />
      </View>
      <Text style={styles.detail}>
        Example{' '}
        <Text style={styles.detailStrong}>{SMS_DATE_FORMAT_EXAMPLE_LABEL}</Text>{' '}
        is stored as{' '}
        <Text style={styles.detailStrong}>{SMS_DATE_STORAGE_EXAMPLE}</Text> when
        SMS text matches any of these (read-only):
      </Text>

      <SmsKeywordChipWell>
        {SMS_DATE_FORMAT_GROUPS.map((group) => (
          <View key={group.title} style={styles.group}>
            <Text style={styles.groupTitle}>{group.title}</Text>
            <View style={styles.groupChips}>
              {group.examples.map((example) => (
                <SmsStaticChip key={example} label={example} variant="date" />
              ))}
            </View>
          </View>
        ))}
      </SmsKeywordChipWell>
      <SettingsDivider style={styles.divider} />
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginBottom: space[16],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: space[4],
  },
  headerTitle: {
    flex: 1,
    minWidth: 0,
  },
  detail: {
    ...smsHelperText.body,
    marginBottom: space[10],
  },
  detailStrong: {
    ...smsHelperText.bodyStrong,
    color: colors.accentPurple,
  },
  /**
   * One sub-header + its example pills. Nesting keeps the well's `gap`
   * (6) only *between* groups — a flat list made the header→pills gap
   * 3 + 6 = 9px and pills→next header 6 + 6 = 12px.
   */
  group: {
    flexBasis: '100%',
    minWidth: 0,
  },
  groupTitle: {
    ...smsHelperText.groupLabel,
    marginBottom: space[3],
    marginLeft: space[2],
    /** Android font padding would pad the text box and inflate the gap below. */
    includeFontPadding: false,
  },
  groupChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    gap: space[6],
  },
  /** Hairline between fields — white, spacing above only. */
  divider: {
    marginTop: space[12],
    backgroundColor: colors.whiteA72,
  },
});
