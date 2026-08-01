/**
 * Shared Option A shell: scope loading / error / account picker, then children.
 * Used by simple masters (tags, payees, …) and Categories so Account-wise
 * always shows the same account list hop.
 */

import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import type { MasterType } from '@/domain/masters';
import { Screen } from '@/ui/components/Screen';
import { MasterAccountPicker } from '@/ui/masters/MasterAccountPicker';
import { colors } from '@/ui/theme/tokens';

export type MasterAccountPickerCopy = {
  entityLabel: string;
  listPath: string;
  masterType: MasterType;
  countSingular: string;
  countPlural: string;
};

type Props = {
  loading: boolean;
  error: string | null;
  needsAccountPicker: boolean;
  picker: MasterAccountPickerCopy;
  children: ReactNode;
};

export function MasterScopeGateShell({
  loading,
  error,
  needsAccountPicker,
  picker,
  children,
}: Props) {
  if (loading) {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
        </View>
      </Screen>
    );
  }

  if (error) {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <View style={styles.centerPad}>
          <Text style={styles.error}>{error}</Text>
        </View>
      </Screen>
    );
  }

  if (needsAccountPicker) {
    return (
      <MasterAccountPicker
        entityLabel={picker.entityLabel}
        listPath={picker.listPath}
        masterType={picker.masterType}
        countSingular={picker.countSingular}
        countPlural={picker.countPlural}
      />
    );
  }

  return <>{children}</>;
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerPad: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
  },
  error: {
    color: colors.moneyNegative,
  },
});