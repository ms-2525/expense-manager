export type PrototypeOptionId = 'a' | 'b' | 'c' | 'd' | 'e';

export type PrototypeOptionMeta = {
  id: PrototypeOptionId;
  letter: string;
  title: string;
  summary: string;
  bestFor: string;
};

export const PROTOTYPE_OPTIONS: PrototypeOptionMeta[] = [
  {
    id: 'a',
    letter: 'A',
    title: 'SMS hero + grouped wells',
    summary:
      'Hero spreadsheet for SMS core. All other fields share one well + shell chrome and even spacing.',
    bestFor: 'Final structure lock for transaction form restyle',
  },
  {
    id: 'b',
    letter: 'B',
    title: 'Definition stack',
    summary:
      'Label-on-top fields + dual footer: 50/50 Cancel|Save, Delete as quiet text under.',
    bestFor: 'Classic mobile forms; long names',
  },
  {
    id: 'c',
    letter: 'C',
    title: 'Sticky amount bar',
    summary:
      'Pinned amount + stacked footer: full-width solid Save, secondary Cancel/Delete row.',
    bestFor: 'Thumb-zone primary; Material-style',
  },
  {
    id: 'd',
    letter: 'D',
    title: 'Sectioned journey',
    summary:
      'Chaptered fields + iOS trailing footer: Cancel left, solid Save capsule right.',
    bestFor: 'Familiar iOS toolbar hierarchy',
  },
  {
    id: 'e',
    letter: 'E',
    title: 'Soft floating cards',
    summary:
      'Floating cards + equal-thirds dock (full-width layout-safe slots, solid Save).',
    bestFor: 'Equal reach; layout-safe dock',
  },
];

export function getPrototypeOption(
  id: string | undefined,
): PrototypeOptionMeta | null {
  if (!id) return null;
  return PROTOTYPE_OPTIONS.find((o) => o.id === id) ?? null;
}
