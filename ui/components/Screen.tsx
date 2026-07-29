import { type ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type ScreenProps = {
  children: ReactNode;
  scroll?: boolean;
  className?: string;
};

/** Full-screen dark shell with safe area (PRD §28). */
export function Screen({ children, scroll = false, className = '' }: ScreenProps) {
  if (scroll) {
    return (
      <SafeAreaView className={`flex-1 bg-background ${className}`}>
        <ScrollView
          className="flex-1"
          contentContainerClassName="flex-grow px-5 pb-8"
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className={`flex-1 bg-background ${className}`}>
      <View className="flex-1 px-5">{children}</View>
    </SafeAreaView>
  );
}
