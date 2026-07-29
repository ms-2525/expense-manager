import { Link, Stack } from 'expo-router';
import { Text, View } from 'react-native';

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Not found', headerShown: true }} />
      <View className="flex-1 items-center justify-center bg-background px-5">
        <Text className="font-bold text-[20px] text-text-primary">
          This screen does not exist.
        </Text>
        <Link href="/" className="mt-4">
          <Text className="font-semibold text-[16px] text-primary">Go home</Text>
        </Link>
      </View>
    </>
  );
}
