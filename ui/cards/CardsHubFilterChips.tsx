import type { CardsHubFilterChip, CardsHubFilterKey } from './cardsHubFilter';
import {
  FilterChipStrip,
  type FilterChipItem,
  type FilterChipTone,
} from '@/ui/components/FilterChipStrip';

type CardsHubFilterChipsProps = {
  chips: readonly CardsHubFilterChip[];
  selectedKey: CardsHubFilterKey;
  onSelect: (key: CardsHubFilterKey) => void;
};

const TONE_BY_KEY: Record<CardsHubFilterKey, FilterChipTone> = {
  all: 'blue',
  paid: 'green',
  due_in: 'amber',
  overdue: 'red',
};

export function CardsHubFilterChips({
  chips,
  selectedKey,
  onSelect,
}: CardsHubFilterChipsProps) {
  const items: FilterChipItem[] = chips.map((c) => ({
    key: c.key,
    label: c.label,
    count: c.count,
    tone: TONE_BY_KEY[c.key],
    accessibilityLabel: `${c.label}, ${c.count} cards`,
  }));

  return (
    <FilterChipStrip
      chips={items}
      selectedKey={selectedKey}
      onSelect={(key) => onSelect(key as CardsHubFilterKey)}
    />
  );
}
