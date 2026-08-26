/**
 * Title + unlabeled option rows. Attach source and Budget parent ⋮.
 * Selected-state pickers (Analysis Period, Home grain) stay on their sheets.
 * Optional leading icon (Budget + / Linked). Attach omits it.
 */

import { Ionicons } from '@expo/vector-icons';
import { type ComponentProps } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AppPressable } from '@/ui/components/AppPressable';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { selectSheetStyles } from '@/ui/components/selectSheetStyles';
import { iconSize, radii, space } from '@/ui/theme/tokens';

export type ActionOptionIcon = {
  name: ComponentProps<typeof Ionicons>['name'];
  color: string;
  backgroundColor?: string;
  borderColor?: string;
};

export type ActionOption<K extends string = string> = {
  key: K;
  label: string;
  icon?: ActionOptionIcon;
};

export function ActionOptionSheet<K extends string>({
  visible,
  title,
  options,
  onDismiss,
  onSelect,
}: {
  visible: boolean;
  title: string;
  options: readonly ActionOption<K>[];
  onDismiss: () => void;
  onSelect: (key: K) => void;
}) {
  return (
    <CenteredOverlay
      visible={visible}
      onDismiss={onDismiss}
      bodyStyle={selectSheetStyles.sheet}
    >
      <Text style={selectSheetStyles.sheetTitle}>{title}</Text>
      {options.map((opt) => (
        <AppPressable
          key={opt.key}
          accessibilityRole="button"
          accessibilityLabel={opt.label}
          onPress={() => {
            onDismiss();
            onSelect(opt.key);
          }}
          style={selectSheetStyles.sheetRow}
        >
          <View style={styles.rowStart}>
            {opt.icon ? (
              <View
                style={[
                  styles.iconWell,
                  opt.icon.backgroundColor != null && {
                    backgroundColor: opt.icon.backgroundColor,
                  },
                  opt.icon.borderColor != null && {
                    borderColor: opt.icon.borderColor,
                  },
                ]}
                pointerEvents="none"
              >
                <Ionicons
                  name={opt.icon.name}
                  size={iconSize.chevron}
                  color={opt.icon.color}
                />
              </View>
            ) : null}
            <Text style={selectSheetStyles.sheetRowLabel}>{opt.label}</Text>
          </View>
        </AppPressable>
      ))}
    </CenteredOverlay>
  );
}

const styles = StyleSheet.create({
  rowStart: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[10],
    flex: 1,
    minWidth: 0,
  },
  /** Same 24px well as compact GroupAddRing / old Linked chip. Not a second button. */
  iconWell: {
    width: space[24],
    height: space[24],
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
});
