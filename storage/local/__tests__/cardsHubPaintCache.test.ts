import {
  cardsHubPaintCacheSizeForTests,
  clearCardsHubPaintCache,
  invalidateCardsHubPaintCache,
  readCardsHubPaintCache,
  writeCardsHubPaintCache,
  type CardsHubPaintCache,
} from '../cardsHubPaintCache';

function paint(
  overrides: Partial<CardsHubPaintCache> = {},
): CardsHubPaintCache {
  return {
    active: [],
    archived: [],
    currencySymbol: '₹',
    dateDisplayFormat: 'DD-MM-YYYY',
    amountDisplayFormat: 'indian',
    todayIso: '2026-08-04',
    ...overrides,
  };
}

describe('cardsHubPaintCache', () => {
  beforeEach(() => {
    clearCardsHubPaintCache();
  });

  it('reads back paint for user', () => {
    writeCardsHubPaintCache('u1', paint({ todayIso: '2026-01-15' }));
    expect(readCardsHubPaintCache('u1')?.todayIso).toBe('2026-01-15');
    expect(readCardsHubPaintCache('u2')).toBeNull();
  });

  it('invalidate drops only that user', () => {
    writeCardsHubPaintCache('u1', paint());
    writeCardsHubPaintCache('u2', paint());
    invalidateCardsHubPaintCache('u1', ['card-a']);
    expect(readCardsHubPaintCache('u1')).toBeNull();
    expect(readCardsHubPaintCache('u2')).not.toBeNull();
  });

  it('clear drops all', () => {
    writeCardsHubPaintCache('u1', paint());
    writeCardsHubPaintCache('u2', paint());
    expect(cardsHubPaintCacheSizeForTests()).toBe(2);
    clearCardsHubPaintCache();
    expect(cardsHubPaintCacheSizeForTests()).toBe(0);
  });
});
