import {
  Text,
  TextInput,
  View,
  type KeyboardTypeOptions,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { fieldStyles } from '@/ui/components/fieldStyles';
import { pickerSheetStyles } from '@/ui/components/pickerSheetStyles';
import { colors } from '@/ui/theme/tokens';

type PickerSheetTypeFieldProps = {
  value: string;
  onChangeText: (next: string) => void;
  onSubmitEditing?: () => void;
  placeholder: string;
  error?: string | null;
  accessibilityLabel: string;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  keyboardType?: KeyboardTypeOptions;
  style?: StyleProp<ViewStyle>;
};

/**
 * Shared “type the value” row at the top of date/time picker sheets.
 * Uses the same field shell chrome as form fields (DRY).
 */
export function PickerSheetTypeField({
  value,
  onChangeText,
  onSubmitEditing,
  placeholder,
  error,
  accessibilityLabel,
  autoCapitalize = 'none',
  keyboardType = 'default',
  style,
}: PickerSheetTypeFieldProps) {
  return (
    <View style={[pickerSheetStyles.typeBlock, style]}>
      <View style={fieldStyles.shell}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          onSubmitEditing={onSubmitEditing}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          autoCapitalize={autoCapitalize}
          autoCorrect={false}
          keyboardType={keyboardType}
          returnKeyType="done"
          style={fieldStyles.valueInput}
          accessibilityLabel={accessibilityLabel}
        />
      </View>
      {error ? <Text style={pickerSheetStyles.typeError}>{error}</Text> : null}
    </View>
  );
}
