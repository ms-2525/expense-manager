import { Stack } from 'expo-router';

import { colors, fonts, fontSize } from '@/ui/theme/tokens';

export default function AccountsStackLayout() {
  return (
    <Stack
      screenOptions={{
        // Single stack title + back — form body has no second heading.
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.textPrimary,
        headerTitleStyle: {
          fontFamily: fonts.semibold,
          fontSize: fontSize.xl,
        },
        headerShadowVisible: false,
        headerBackTitle: 'Back',
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="new" options={{ title: 'New account' }} />
      <Stack.Screen name="[id]/edit" options={{ title: 'Edit account' }} />
    </Stack>
  );
}
