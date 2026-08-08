/**
 * Settings → Intelligence → SMS Helper → (sparkles) → SMS Autofill
 */

import { StyleSheet, Text, View } from 'react-native';

import {
  SmsAutofillSettingsSection,
} from '@/features/smsAutofill';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { KeyboardAwareScroll } from '@/ui/components/KeyboardAwareScroll';
import { Screen } from '@/ui/components/Screen';
import { smsHelperText } from '@/ui/sms/smsHelperStyles';
import { colors, space } from '@/ui/theme/tokens';

export default function SmsAutofillSettingsScreen() {
  const { userId } = useDataMode();

  if (!userId) {
    return (
      <Screen edges={['bottom', 'left', 'right']}>
        <View style={styles.center}>
          <Text style={styles.muted}>Profile not ready.</Text>
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['bottom', 'left', 'right']}>
      <KeyboardAwareScroll contentContainerStyle={styles.content}>
        <SmsAutofillSettingsSection userId={userId} />
      </KeyboardAwareScroll>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: space[4],
    paddingBottom: space[32],
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space[16],
  },
  muted: {
    ...smsHelperText.body,
    color: colors.textMuted,
  },
});
