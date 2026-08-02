import { StyleSheet, Text, View } from 'react-native';

import {
  SMS_DATE_FORMAT_EXAMPLE_LABEL,
  SMS_DATE_FORMAT_FOOTNOTE,
  SMS_DATE_FORMAT_GROUPS,
  SMS_DATE_STORAGE_EXAMPLE,
} from '@/domain/sms/supportedDateFormats';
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

      {SMS_DATE_FORMAT_GROUPS.map((group) => (
        <View key={group.title} style={styles.group}>
          <Text style={styles.groupTitle}>{group.title}</Text>
          <SmsKeywordChipWell>
            {group.examples.map((example) => (
              <SmsStaticChip key={example} label={example} variant="currency" />
            ))}
          </SmsKeywordChipWell>
        </View>
      ))}

      <Text style={styles.footnote}>{SMS_DATE_FORMAT_FOOTNOTE}</Text>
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
  },
  group: {
    marginBottom: space[10],
  },
  groupTitle: {
    ...smsHelperText.groupLabel,
    marginBottom: space[6],
    marginLeft: space[2],
  },
  footnote: {
    ...smsHelperText.body,
    marginTop: space[2],
    paddingHorizontal: space[2],
    color: colors.textMuted,
  },
});
