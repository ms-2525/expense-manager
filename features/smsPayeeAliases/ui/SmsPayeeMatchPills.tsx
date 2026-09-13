/**
 * 2+ SMS payee hits — tappable names under the Payee field.
 */

import { StyleSheet, View } from 'react-native';

import { FilterChip } from '@/ui/components/FilterChipStrip';
import { space } from '@/ui/theme/tokens';

import type { PayeeMatchHit } from '../domain';

export function SmsPayeeMatchPills({
  hits,
  onPick,
}: {
  hits: readonly PayeeMatchHit[];
  onPick: (payeeId: string) => void;
}) {
  if (hits.length < 2) return null;
  return (
    <View style={styles.wrap}>
      {hits.map((hit) => (
        <FilterChip
          key={hit.payeeId}
          chip={{
            key: hit.payeeId,
            label: hit.name,
            accessibilityLabel: `Use payee ${hit.name}`,
          }}
          selected={false}
          onPress={() => onPick(hit.payeeId)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: space[6],
    // Group adds gap space[12] (12px) above this row. Pull up by space[3]
    // so the payee field → pills gap is 9px = 50% of the original 18px.
    marginTop: -space[3],
  },
});
