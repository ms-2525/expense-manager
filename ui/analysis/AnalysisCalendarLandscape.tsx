/**
 * Full-screen landscape cash-flow calendar.
 * Portals to OverlayHost (never under a screen ScrollView).
 */

import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppPressable } from '@/ui/components/AppPressable';
import { SwapFadeView, useOverlayMount } from '@/ui/motion';
import { OverlayPortal } from '@/ui/overlay/OverlayHost';
import { colors, fonts, fontSize, iconSize, radii, space } from '@/ui/theme/tokens';

type Props = {
  visible: boolean;
  scopeChrome?: ReactNode;
  railChrome: ReactNode;
  grid: ReactNode;
  /** Hosted day/chip list — replaces the grid (same sheet, no nested Modal). */
  panel?: ReactNode;
  onClose: () => void;
};

export function AnalysisCalendarLandscape({
  visible,
  scopeChrome,
  railChrome,
  grid,
  panel,
  onClose,
}: Props) {
  const insets = useSafeAreaInsets();
  const { mounted, showContent } = useOverlayMount(visible);
  if (!mounted) return null;

  return (
    <OverlayPortal>
      <Modal
        visible={showContent}
        animationType="fade"
        presentationStyle="fullScreen"
        supportedOrientations={[
          'landscape',
          'landscape-left',
          'landscape-right',
        ]}
        statusBarTranslucent
        onRequestClose={onClose}
      >
        <GestureHandlerRootView style={styles.root}>
          <View
            style={[
              styles.root,
              {
                paddingTop: insets.top,
                paddingBottom: insets.bottom,
                paddingLeft: insets.left,
                paddingRight: insets.right,
              },
            ]}
          >
            <View style={styles.row}>
              <ScrollView
                style={styles.rail}
                contentContainerStyle={styles.railInner}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                <AppPressable
                  accessibilityRole="button"
                  accessibilityLabel="Back to cash-flow calendar"
                  style={styles.backBtn}
                  onPress={onClose}
                >
                  <Ionicons
                    name="phone-portrait-outline"
                    size={iconSize.chevron}
                    color={colors.textPrimary}
                  />
                  <Text style={styles.backBtnLabel}>Back</Text>
                </AppPressable>
                {scopeChrome}
                {railChrome}
              </ScrollView>
              <View style={styles.grid}>
                <SwapFadeView
                  swapKey={panel ? 'panel' : 'grid'}
                  style={styles.gridFill}
                >
                  {panel ?? grid}
                </SwapFadeView>
              </View>
            </View>
          </View>
        </GestureHandlerRootView>
      </Modal>
    </OverlayPortal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  row: {
    flex: 1,
    flexDirection: 'row',
    minHeight: 0,
  },
  rail: {
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: '25%',
    maxWidth: '25%',
    borderRightWidth: 1,
    borderRightColor: colors.strokeStrong,
  },
  railInner: {
    paddingHorizontal: space[8],
    paddingVertical: space[8],
    gap: space[8],
  },
  grid: {
    flex: 1,
    minWidth: 0,
    minHeight: 0,
    paddingVertical: space[8],
    paddingHorizontal: space[6],
  },
  gridFill: {
    flex: 1,
    minWidth: 0,
    minHeight: 0,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[6],
    alignSelf: 'flex-start',
    paddingVertical: space[6],
    paddingHorizontal: space[8],
    borderRadius: radii.sm,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.surface,
  },
  backBtnLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.sm,
    color: colors.textPrimary,
  },
});
