/**
 * Shared Option A shell: scope loading / error / account picker, then children.
 * Used by simple masters (tags, payees, …) and Categories so Account-wise
 * always shows the same account list hop.
 */

import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import type { MasterType } from '@/domain/masters';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { LoadingCenter } from '@/ui/components/LoadingSpinner';
import { Screen } from '@/ui/components/Screen';
import { MasterAccountPicker } from '@/ui/masters/MasterAccountPicker';
import { listRefreshPaint } from '@/ui/presentation/listRefreshPaint';
import { space } from '@/ui/theme/tokens';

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
  /** False until the first successful scope read (default `'global'` is not success). */
  hasPainted?: boolean;
  needsAccountPicker: boolean;
  picker: MasterAccountPickerCopy;
  onRetry: () => void;
  children: ReactNode;
};

export function MasterScopeGateShell({
  loading,
  error,
  hasPainted = false,
  needsAccountPicker,
  picker,
  onRetry,
  children,
}: Props) {
  const paint = listRefreshPaint({
    loading,
    error,
    rowCount: hasPainted ? 1 : 0,
  });

  if (paint === 'loading') {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <LoadingCenter />
      </Screen>
    );
  }

  if (paint === 'error') {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <View style={styles.centerPad}>
          <LoadErrorState
            title="Could not load"
            body={error ?? 'Could not load master scope.'}
            onRetry={onRetry}
          />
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
  centerPad: {
    flex: 1,
    paddingTop: space[24],
    justifyContent: 'center',
  },
});