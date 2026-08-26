/**
 * Cards hub source cycle — one selected FilterChip on the AppHeader title line.
 * Tap advances All → Accounts → Trackers. Chip well + default FilterChip type
 * (smaller than the Cards title). Not a second pill kit.
 */

import { FilterChip } from '@/ui/components/FilterChipStrip';

import {
  cycleBillTrackerSourceFilter,
  type BillTrackerSourceFilter,
} from '../domain';
import { billTrackerSourceCyclePaint } from './sourceCyclePaint';

type BillTrackerSourceCycleProps = {
  selectedKey: BillTrackerSourceFilter;
  accountCount: number;
  trackerCount: number;
  onSelect: (key: BillTrackerSourceFilter) => void;
};

export function BillTrackerSourceCycle({
  selectedKey,
  accountCount,
  trackerCount,
  onSelect,
}: BillTrackerSourceCycleProps) {
  const paint = billTrackerSourceCyclePaint(
    selectedKey,
    accountCount,
    trackerCount,
  );
  return (
    <FilterChip
      chip={{
        key: selectedKey,
        label: paint.label,
        count: paint.count,
        tone: paint.tone,
        accessibilityLabel: paint.accessibilityLabel,
      }}
      selected
      onPress={() => onSelect(cycleBillTrackerSourceFilter(selectedKey))}
    />
  );
}
