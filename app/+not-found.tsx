import { Stack, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { EmptyState } from '@/ui/components/EmptyState';
import { Screen } from '@/ui/components/Screen';
import { space } from '@/ui/theme/tokens';

export default function NotFoundScreen() {
  const router = useRouter();
  return (
    <>
      <Stack.Screen options={{ title: 'Not found', headerShown: true }} />
      <Screen edges={['left', 'right', 'bottom']}>
        <View style={styles.center}>
          <EmptyState
            icon="alert-circle-outline"
            title="This screen does not exist."
            body="The link may be old, or that page was removed."
            actionLabel="Go home"
            onAction={() => router.replace('/')}
          />
        </View>
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    paddingTop: space[24],
  },
});
