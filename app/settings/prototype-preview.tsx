/**
 * Thin route → loads one prototype option by ?option=a|b|c|d|e
 */

import { Stack, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import {
  getPrototypeOption,
  OptionA,
  OptionB,
  OptionC,
  OptionD,
  OptionE,
} from '@/prototype/transaction-screens';
import { Screen } from '@/ui/components/Screen';
import { colors, fonts, fontSize, moneyFlow, space } from '@/ui/theme/tokens';

export default function PrototypePreviewScreen() {
  const { option } = useLocalSearchParams<{ option?: string }>();
  const meta = getPrototypeOption(
    typeof option === 'string' ? option : undefined,
  );

  if (!meta) {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <View style={styles.miss}>
          <Text style={styles.missText}>Unknown prototype option.</Text>
        </View>
      </Screen>
    );
  }

  const body =
    meta.id === 'a' ? (
      <OptionA />
    ) : meta.id === 'b' ? (
      <OptionB />
    ) : meta.id === 'c' ? (
      <OptionC />
    ) : meta.id === 'd' ? (
      <OptionD />
    ) : (
      <OptionE />
    );

  // Default expense wash under the nav title for Option A (body also tints).
  const headerTint =
    meta.id === 'a' ? moneyFlow.expense.screenTint : undefined;

  return (
    <>
      <Stack.Screen
        options={{
          title: `${meta.letter} · ${meta.title}`,
          ...(headerTint
            ? {
                headerStyle: { backgroundColor: 'transparent' },
                headerShadowVisible: false,
                contentStyle: { backgroundColor: colors.background },
                headerBackground: () => (
                  <View style={styles.headerWashRoot}>
                    <View style={styles.headerWashBase} />
                    <View
                      style={[
                        styles.headerWashTint,
                        { backgroundColor: headerTint },
                      ]}
                    />
                  </View>
                ),
              }
            : null),
        }}
      />
      {body}
    </>
  );
}

const styles = StyleSheet.create({
  miss: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space[24],
  },
  missText: {
    fontFamily: fonts.medium,
    fontSize: fontSize.body,
    color: colors.textMuted,
  },
  headerWashRoot: {
    flex: 1,
  },
  headerWashBase: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.background,
  },
  headerWashTint: {
    ...StyleSheet.absoluteFill,
  },
});
