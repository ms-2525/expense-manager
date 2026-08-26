import { Text } from 'react-native';

import { fieldStyles } from '@/ui/components/fieldStyles';

/**
 * Live billing-cycle / grace example under the field
 * (AccountForm + BillTrackerForm). Null/empty → nothing.
 */
export function CycleLiveHint({ children }: { children: string | null }) {
  if (!children) return null;
  return (
    <Text style={fieldStyles.cycleLiveHint} accessibilityLiveRegion="polite">
      {children}
    </Text>
  );
}
